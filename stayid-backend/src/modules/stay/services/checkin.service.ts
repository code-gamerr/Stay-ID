import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { paymentTypeLabel } from '../payment-type-label';
import { CheckinDto } from '../dto/checkin.dto';
import { ActivateCheckinDto, CreateCheckinPaymentQrDto } from '../dto/checkin-payment.dto';
import { serializeCheckinMeta, parseCheckinMeta } from '../checkin-payment-meta';
import { computeCheckinTotals } from '../checkin-adjustment';
import { StayRepository } from '../repositories/stay.repository';
import { PrismaService } from '../../../database/prisma.service';
import { AuditService } from '../../../shared/audit/audit.service';
import { NotificationDispatchService } from '../../../shared/notifications/notification-dispatch.service';
import { TenantLifecycleService } from '../../tenant/services/tenant-lifecycle.service';
import { PaymentService } from '../../signup/services/payment.service';

@Injectable()
export class CheckinService {
  constructor(
    private readonly repo: StayRepository,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly payment: PaymentService,
    private readonly notifications: NotificationDispatchService,
    private readonly tenantLifecycle: TenantLifecycleService,
  ) {}

  getPaymentConfig() {
    return this.payment.getPublicPaymentConfig();
  }

  async checkin(dto: CheckinDto, actorAuthUserId?: string) {
    await this.assertRoomAvailable(dto);

    const stay = await this.repo.createStay(
      {
        user: { connect: { userId: dto.userId } },
        property: { connect: { propertyId: dto.propertyId } },
        room: { connect: { roomId: dto.roomId } },
        ...(dto.bedId ? { bed: { connect: { bedId: dto.bedId } } } : {}),
        notes: dto.notes,
      },
      dto.depositAmount,
      {
        propertyId: dto.propertyId,
        roomId: dto.roomId,
        userId: dto.userId,
        bedId: dto.bedId,
      },
    );

    if (dto.monthlyRent > 0) {
      await this.prisma.payment.create({
        data: {
          stayId: stay.stayId,
          amount: dto.monthlyRent,
          paidAmount: 0,
          paymentType: 'RENT',
          status: 'PENDING',
          dueAt: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 5),
        },
      });
    }

    await this.audit.log({
      actorAuthUserId,
      action: 'stay.checkin',
      resourceType: 'stay',
      resourceId: stay.stayId,
      afterState: { stayId: stay.stayId, userId: dto.userId, propertyId: dto.propertyId },
    });

    await this.tenantLifecycle.handleCheckinActivated(stay.stayId);

    return stay;
  }

  async createCheckinPaymentQr(dto: CreateCheckinPaymentQrDto, actorAuthUserId?: string) {
    const baseBreakdown = dto.breakdown
      .filter((l) => l.amount > 0)
      .map((l) => ({
        paymentType: l.paymentType.toUpperCase(),
        label: l.label?.trim() || paymentTypeLabel(l.paymentType),
        amount: l.amount,
      }));

    if (!baseBreakdown.length) {
      throw new BadRequestException('Add at least one charge with amount greater than zero');
    }

    const totals = computeCheckinTotals(baseBreakdown, dto.adjustment ?? null);
    const { totalInr, subtotalInr, displayBreakdown, paymentBreakdown, adjustment } = totals;

    const depositAmount =
      paymentBreakdown.find((l) => l.paymentType === 'DEPOSIT')?.amount ??
      baseBreakdown.find((l) => l.paymentType === 'DEPOSIT')?.amount ??
      0;

    await this.assertRoomAvailable(dto);

    const existingPending = await this.repo.findReservedCheckin(
      dto.userId,
      dto.propertyId,
      dto.roomId,
    );

    await this.repo.cancelReservedStaysForUser(dto.userId, existingPending?.stayId);

    const stay = existingPending
      ? await this.repo.refreshReservedStay(existingPending.stayId, depositAmount, paymentBreakdown)
      : await this.repo.createReservedStay(
          {
            user: { connect: { userId: dto.userId } },
            property: { connect: { propertyId: dto.propertyId } },
            room: { connect: { roomId: dto.roomId } },
            ...(dto.bedId ? { bed: { connect: { bedId: dto.bedId } } } : {}),
            notes: dto.notes,
          },
          depositAmount,
          paymentBreakdown,
        );

    if (totalInr <= 0) {
      const qrMeta = {
        qrCodeId: 'WAIVED_ZERO',
        waived: true,
        imageUrl: null as string | null,
        amountPaise: 0,
        totalInr,
        subtotalInr,
        breakdown: displayBreakdown,
        adjustment,
        mock: false,
        monthlyRent: dto.monthlyRent,
      };

      await this.prisma.stay.update({
        where: { stayId: stay.stayId },
        data: { notes: serializeCheckinMeta(qrMeta) },
      });

      await this.audit.log({
        actorAuthUserId,
        action: 'stay.checkin_waived',
        resourceType: 'stay',
        resourceId: stay.stayId,
        afterState: { stayId: stay.stayId, totalInr, adjustment },
      });

      const activated = await this.repo.activateReservedStay(
        stay.stayId,
        {
          propertyId: stay.propertyId,
          roomId: stay.roomId,
          userId: stay.userId,
          bedId: stay.bedId ?? undefined,
        },
        dto.monthlyRent,
      );

      await this.audit.log({
        actorAuthUserId,
        action: 'stay.checkin_activated',
        resourceType: 'stay',
        resourceId: stay.stayId,
        afterState: { manual: false, waived: true, qrCodeId: 'WAIVED_ZERO' },
      });

      const property = await this.prisma.property.findUnique({
        where: { propertyId: stay.propertyId },
        select: { ownerId: true, propertyName: true },
      });
      const tenant = await this.prisma.user.findUnique({
        where: { userId: stay.userId },
        select: { fullName: true },
      });
      if (property && (await this.notifications.shouldNotify(property.ownerId, 'checkin'))) {
        await this.notifications.dispatch({
          ownerId: property.ownerId,
          trigger: 'CHECKIN',
          title: 'Check-in completed',
          body: `${tenant?.fullName ?? 'Tenant'} checked in at ${property.propertyName} (payment waived).`,
          userId: stay.userId,
          stayId: stay.stayId,
        });
      }

      await this.tenantLifecycle.handleCheckinActivated(activated.stayId);

      return {
        stay_id: activated.stayId,
        status: activated.status,
        subtotal_inr: subtotalInr,
        total_inr: totalInr,
        zero_amount: true,
        activated: true,
        adjustment: adjustment
          ? {
              type: adjustment.type,
              percent: adjustment.percent,
              amount_inr: adjustment.amountInr,
              reason: adjustment.reason,
            }
          : null,
        breakdown: displayBreakdown.map((l) => ({
          payment_type: l.paymentType,
          label: l.label,
          amount: l.amount,
          is_deduction: l.paymentType === 'DISCOUNT',
        })),
        qr_code_id: null,
        image_url: null,
        payment_mode: this.payment.mode(),
        razorpay_key_id: this.payment.razorpayKeyId(),
        mock: false,
      };
    }

    let qr: { qrCodeId: string; imageUrl: string | null; mock: boolean };
    const amountPaise = Math.round(totalInr * 100);
    try {
      qr = await this.payment.createUpiQr({
      amountPaise,
      description: `nexStayIn check-in · ${stay.stayId.slice(0, 8)}`,
        notes: {
          stayId: stay.stayId,
          userId: dto.userId,
          propertyId: dto.propertyId,
        },
      });
    } catch (err) {
      if (!existingPending) {
        await this.prisma.stay.delete({ where: { stayId: stay.stayId } }).catch(() => undefined);
      }
      const message = err instanceof Error ? err.message : 'Razorpay QR creation failed';
      throw new BadRequestException(
        message.includes('Razorpay') || message.includes('configured')
          ? message
          : `Could not create Razorpay QR: ${message}. Check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.`,
      );
    }

    const qrMeta = {
      qrCodeId: qr.qrCodeId,
      imageUrl: qr.imageUrl,
      amountPaise,
      totalInr,
      subtotalInr,
      breakdown: displayBreakdown,
      adjustment,
      mock: qr.mock,
      monthlyRent: dto.monthlyRent,
    };

    await this.prisma.stay.update({
      where: { stayId: stay.stayId },
      data: { notes: serializeCheckinMeta(qrMeta) },
    });

    await this.audit.log({
      actorAuthUserId,
      action: 'stay.checkin_qr_created',
      resourceType: 'stay',
      resourceId: stay.stayId,
      afterState: { stayId: stay.stayId, qrCodeId: qr.qrCodeId, totalInr },
    });

    return {
      stay_id: stay.stayId,
      status: 'RESERVED',
      subtotal_inr: subtotalInr,
      total_inr: totalInr,
      zero_amount: false,
      adjustment: adjustment
        ? {
            type: adjustment.type,
            percent: adjustment.percent,
            amount_inr: adjustment.amountInr,
            reason: adjustment.reason,
          }
        : null,
      breakdown: displayBreakdown.map((l) => ({
        payment_type: l.paymentType,
        label: l.label,
        amount: l.amount,
        is_deduction: l.paymentType === 'DISCOUNT',
      })),
      qr_code_id: qr.qrCodeId,
      image_url: qr.imageUrl,
      payment_mode: this.payment.mode(),
      razorpay_key_id: this.payment.razorpayKeyId(),
      mock: qr.mock,
    };
  }

  async getCheckinPaymentStatus(stayId: string) {
    const stay = await this.prisma.stay.findUnique({ where: { stayId } });
    if (!stay) throw new NotFoundException('Stay not found');
    const meta = parseCheckinMeta(stay.notes);
    if (!meta) throw new BadRequestException('No check-in payment session for this stay');

    if (meta.waived || meta.qrCodeId === 'WAIVED_ZERO' || meta.totalInr <= 0) {
      return {
        stay_id: stayId,
        stay_status: stay.status,
        qr_code_id: meta.qrCodeId,
        image_url: meta.imageUrl,
        total_inr: meta.totalInr,
        amount_received_paise: 0,
        payments_count: 0,
        paid: true,
        qr_status: 'closed',
        mock: meta.mock,
      };
    }

    const qr = await this.payment.fetchUpiQr(meta.qrCodeId);
    const paid =
      qr.payments_count_received > 0 &&
      qr.payments_amount_received >= meta.amountPaise - 1;

    return {
      stay_id: stayId,
      stay_status: stay.status,
      qr_code_id: meta.qrCodeId,
      image_url: meta.imageUrl,
      total_inr: meta.totalInr,
      amount_received_paise: qr.payments_amount_received,
      payments_count: qr.payments_count_received,
      paid,
      qr_status: qr.status,
      mock: meta.mock,
    };
  }

  async activateCheckin(stayId: string, dto: ActivateCheckinDto, actorAuthUserId?: string) {
    const stay = await this.prisma.stay.findUnique({ where: { stayId } });
    if (!stay) throw new NotFoundException('Stay not found');
    if (stay.status !== 'RESERVED') {
      throw new BadRequestException('Stay is not awaiting check-in payment');
    }

    const meta = parseCheckinMeta(stay.notes);
    if (!meta) throw new BadRequestException('Missing check-in payment metadata');

    if (!dto.manual) {
      if (meta.waived || meta.qrCodeId === 'WAIVED_ZERO' || meta.totalInr <= 0) {
        // zero-amount waived check-ins do not require QR payment
      } else {
      const status = await this.getCheckinPaymentStatus(stayId);
      if (!status.paid) {
        throw new BadRequestException(
          'Payment not received on QR yet. Ask the tenant to scan and pay, or confirm cash received.',
        );
      }
      }
    }

    const activated = await this.repo.activateReservedStay(
      stayId,
      {
        propertyId: stay.propertyId,
        roomId: stay.roomId,
        userId: stay.userId,
        bedId: stay.bedId ?? undefined,
      },
      meta.monthlyRent,
    );

    await this.audit.log({
      actorAuthUserId,
      action: 'stay.checkin_activated',
      resourceType: 'stay',
      resourceId: stayId,
      afterState: { manual: Boolean(dto.manual), qrCodeId: meta.qrCodeId },
    });

    const property = await this.prisma.property.findUnique({
      where: { propertyId: stay.propertyId },
      select: { ownerId: true, propertyName: true },
    });
    const tenant = await this.prisma.user.findUnique({
      where: { userId: stay.userId },
      select: { fullName: true },
    });
    if (property && (await this.notifications.shouldNotify(property.ownerId, 'checkin'))) {
      await this.notifications.dispatch({
        ownerId: property.ownerId,
        trigger: 'CHECKIN',
        title: 'Check-in completed',
        body: `${tenant?.fullName ?? 'Tenant'} checked in at ${property.propertyName}.`,
        userId: stay.userId,
        stayId,
      });
    }

    await this.tenantLifecycle.handleCheckinActivated(stayId);

    return {
      stay_id: activated.stayId,
      status: activated.status,
      user_id: activated.userId,
    };
  }

  private async assertRoomAvailable(dto: {
    userId: string;
    propertyId: string;
    roomId: string;
    bedId?: string;
  }) {
    const existing = await this.prisma.activeStayStatus.findUnique({
      where: { userId: dto.userId },
    });
    if (existing?.activeStay) {
      throw new BadRequestException('Tenant already has an active stay');
    }

    const room = await this.prisma.room.findUnique({ where: { roomId: dto.roomId } });
    if (!room || room.propertyId !== dto.propertyId) {
      throw new BadRequestException('Room does not belong to property');
    }

    if (dto.bedId) {
      const bed = await this.prisma.bed.findUnique({ where: { bedId: dto.bedId } });
      if (!bed || bed.roomId !== dto.roomId) {
        throw new BadRequestException('Bed does not belong to room');
      }
      if (bed.status !== 'AVAILABLE') {
        throw new BadRequestException('Bed is not available');
      }
    }

    const reservedOtherTenant = await this.prisma.stay.findFirst({
      where: { roomId: dto.roomId, status: 'RESERVED', userId: { not: dto.userId } },
    });
    if (reservedOtherTenant) {
      throw new BadRequestException(
        'This room is waiting on another tenant’s check-in payment. Choose a different room or complete that check-in first.',
      );
    }

    const activeInRoom = await this.prisma.occupancy.count({
      where: { roomId: dto.roomId, isActive: true },
    });
    const reservedByOthers = await this.prisma.stay.count({
      where: {
        roomId: dto.roomId,
        status: 'RESERVED',
        userId: { not: dto.userId },
      },
    });
    if (activeInRoom + reservedByOthers >= room.capacity) {
      throw new BadRequestException('Room is at capacity');
    }
  }

  async cancelCheckinPayment(stayId: string, actorAuthUserId?: string) {
    const stay = await this.prisma.stay.findUnique({ where: { stayId } });
    if (!stay) throw new NotFoundException('Stay not found');
    if (stay.status !== 'RESERVED') {
      throw new BadRequestException('Only a pending check-in payment can be cancelled');
    }

    await this.prisma.stay.delete({ where: { stayId } });

    await this.audit.log({
      actorAuthUserId,
      action: 'stay.checkin_cancelled',
      resourceType: 'stay',
      resourceId: stayId,
      afterState: { userId: stay.userId, roomId: stay.roomId },
    });

    return { cancelled: true, stay_id: stayId };
  }
}
