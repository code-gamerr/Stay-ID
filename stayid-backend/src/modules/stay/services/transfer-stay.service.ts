import { lockStayPayments } from '../checkout-transition';
import { lockAllocation } from '../room-allocation';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BedStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { NotificationDispatchService } from '../../../shared/notifications/notification-dispatch.service';
import { TransferStayDto } from '../dto/transfer-stay.dto';
import { syncBillingAfterRoomTransfer } from '../stay-room-billing';

@Injectable()
export class TransferStayService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationDispatchService,
  ) {}

  async transfer(stayId: string, dto: TransferStayDto, ownerId: string, actorAuthUserId?: string) {
    const stay = await this.prisma.stay.findUnique({
      where: { stayId },
      include: {
        user: { select: { fullName: true } },
        property: { select: { ownerId: true, propertyName: true } },
        room: { select: { roomId: true, roomNumber: true, monthlyRent: true, depositAmount: true } },
        bed: { select: { bedId: true } },
      },
    });
    if (!stay) throw new NotFoundException('Stay not found');
    if (stay.property.ownerId !== ownerId) throw new ForbiddenException('Stay not accessible');
    if (!['ACTIVE', 'CHECKOUT_PENDING'].includes(stay.status)) {
      throw new BadRequestException('Only active stays can be transferred');
    }
    if (stay.roomId === dto.roomId) {
      throw new BadRequestException('Tenant is already in this room');
    }

    const targetRoom = await this.prisma.room.findFirst({
      where: { roomId: dto.roomId, propertyId: stay.propertyId, status: 'ACTIVE' },
      include: { beds: true },
    });
    if (!targetRoom) throw new NotFoundException('Target room not found in this property');

    if (dto.bedId) {
      const bed = targetRoom.beds.find((b) => b.bedId === dto.bedId);
      if (!bed || bed.status !== BedStatus.AVAILABLE) {
        throw new BadRequestException('Selected bed is not available');
      }
    }

    const oldBedId = stay.bedId;
    const oldRoomId = stay.roomId;
    const oldRoomRates = {
      roomNumber: stay.room.roomNumber,
      monthlyRent: Number(stay.room.monthlyRent),
      depositAmount: Number(stay.room.depositAmount),
    };
    const newRoomRates = {
      roomNumber: targetRoom.roomNumber,
      monthlyRent: Number(targetRoom.monthlyRent),
      depositAmount: Number(targetRoom.depositAmount),
    };

    const { updated, billingChanges } = await this.prisma.$transaction(async (tx) => {
      await lockAllocation(tx, {
        userId: stay.userId, propertyId: stay.propertyId, roomId: dto.roomId, bedId: dto.bedId,
      }, stayId);
      const current = await tx.$queryRaw<{ stay_id: string }[]>`
        SELECT stay_id FROM stay.stays WHERE stay_id = ${stayId}::uuid
          AND room_id = ${oldRoomId}::uuid AND status IN ('ACTIVE', 'CHECKOUT_PENDING')
        FOR UPDATE`;
      if (!current.length) throw new BadRequestException('Stay changed before transfer');
      await lockStayPayments(tx, stayId);
      if (oldBedId) {
        await tx.bed.update({ where: { bedId: oldBedId }, data: { status: BedStatus.AVAILABLE } });
      }
      if (dto.bedId) {
        await tx.bed.update({ where: { bedId: dto.bedId }, data: { status: BedStatus.OCCUPIED } });
      }

      await tx.occupancy.updateMany({
        where: { stayId, isActive: true },
        data: { isActive: false, occupiedUntil: new Date(), stayId: null },
      });

      await tx.occupancy.create({
        data: {
          propertyId: stay.propertyId,
          roomId: dto.roomId,
          stayId,
          userId: stay.userId,
          occupiedFrom: new Date(),
          isActive: true,
        },
      });

      await tx.activeStayStatus.update({
        where: { userId: stay.userId },
        data: { currentRoomId: dto.roomId },
      });

      const billingChanges = await syncBillingAfterRoomTransfer(tx, stayId, oldRoomRates, newRoomRates);

      const transferNote = [
        `Transferred from room ${stay.room.roomNumber} to ${targetRoom.roomNumber}.`,
        oldRoomRates.monthlyRent !== newRoomRates.monthlyRent
          ? `Rent updated ₹${oldRoomRates.monthlyRent.toLocaleString('en-IN')} → ₹${newRoomRates.monthlyRent.toLocaleString('en-IN')}.`
          : null,
        oldRoomRates.depositAmount !== newRoomRates.depositAmount
          ? `Deposit updated ₹${oldRoomRates.depositAmount.toLocaleString('en-IN')} → ₹${newRoomRates.depositAmount.toLocaleString('en-IN')}.`
          : null,
      ]
        .filter(Boolean)
        .join(' ');

      const next = await tx.stay.update({
        where: { stayId },
        data: {
          roomId: dto.roomId,
          bedId: dto.bedId ?? null,
          status: 'ACTIVE',
          notes: stay.notes ? `${stay.notes}\n${transferNote}` : transferNote,
        },
        include: {
          room: { select: { roomNumber: true, monthlyRent: true, depositAmount: true } },
          bed: { select: { bedLabel: true } },
          user: { select: { fullName: true } },
        },
      });

      await tx.auditLog.create({
        data: {
          actorAuthUserId,
          action: 'stay.transferred',
          resourceType: 'stay.stays',
          resourceId: stayId,
          beforeState: { roomId: oldRoomId, bedId: oldBedId, ...oldRoomRates },
          afterState: { roomId: dto.roomId, bedId: dto.bedId ?? null, ...newRoomRates, billingChanges },
        },
      });

      return { updated: next, billingChanges };
    });

    await this.notifications.dispatch({
      ownerId,
      trigger: 'CUSTOM',
      title: 'Room transfer completed',
      body: `${stay.user.fullName} moved to room ${updated.room.roomNumber}${updated.bed ? ` · bed ${updated.bed.bedLabel}` : ''}.`,
      userId: stay.userId,
      stayId,
    });

    const rentChanged = billingChanges.old_monthly_rent !== billingChanges.new_monthly_rent;
    const depositChanged = billingChanges.old_deposit !== billingChanges.new_deposit;
    let tenantBody = `You have been moved to room ${updated.room.roomNumber} at ${stay.property.propertyName}.`;
    if (rentChanged) {
      tenantBody += ` Monthly rent is now ₹${billingChanges.new_monthly_rent.toLocaleString('en-IN')}.`;
    }
    if (billingChanges.deposit_top_up_created) {
      tenantBody += ` Additional deposit of ₹${billingChanges.deposit_top_up_amount.toLocaleString('en-IN')} is due.`;
    } else if (depositChanged) {
      tenantBody += ` Security deposit updated to ₹${billingChanges.new_deposit.toLocaleString('en-IN')}.`;
    }

    await this.prisma.tenantInAppNotification.create({
      data: {
        userId: stay.userId,
        title: `Room changed — ${stay.property.propertyName}`,
        body: tenantBody,
        payload: {
          type: 'room_transfer',
          stayId,
          propertyId: stay.propertyId,
          propertyName: stay.property.propertyName,
          oldRoomNumber: stay.room.roomNumber,
          newRoomNumber: updated.room.roomNumber,
          billingChanges,
        },
      },
    });

    return {
      stay_id: updated.stayId,
      tenant: updated.user.fullName,
      property_name: stay.property.propertyName,
      room_number: updated.room.roomNumber,
      bed_label: updated.bed?.bedLabel ?? null,
      status: updated.status,
      billing_changes: billingChanges,
    };
  }

  async previewBilling(stayId: string, targetRoomId: string, ownerId: string) {
    const stay = await this.prisma.stay.findUnique({
      where: { stayId },
      include: {
        property: { select: { ownerId: true } },
        room: { select: { roomNumber: true, monthlyRent: true, depositAmount: true } },
      },
    });
    if (!stay) throw new NotFoundException('Stay not found');
    if (stay.property.ownerId !== ownerId) throw new ForbiddenException('Stay not accessible');

    const targetRoom = await this.prisma.room.findFirst({
      where: { roomId: targetRoomId, propertyId: stay.propertyId },
      select: { roomNumber: true, monthlyRent: true, depositAmount: true },
    });
    if (!targetRoom) throw new NotFoundException('Target room not found');

    const oldRent = Number(stay.room.monthlyRent);
    const newRent = Number(targetRoom.monthlyRent);
    const oldDeposit = Number(stay.room.depositAmount);
    const newDeposit = Number(targetRoom.depositAmount);

    return {
      current_room: stay.room.roomNumber,
      target_room: targetRoom.roomNumber,
      old_monthly_rent: oldRent,
      new_monthly_rent: newRent,
      rent_difference: newRent - oldRent,
      old_deposit: oldDeposit,
      new_deposit: newDeposit,
      deposit_difference: newDeposit - oldDeposit,
      deposit_top_up_due: Math.max(0, newDeposit - oldDeposit),
    };
  }
}
