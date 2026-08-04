import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

export type CheckinMeta = {
  propertyId: string;
  roomId: string;
  userId: string;
  bedId?: string;
};

@Injectable()
export class StayRepository {
  constructor(private readonly prisma: PrismaService) {}

  createReservedStay(
    stayData: Prisma.StayCreateInput,
    depositAmount: number,
    breakdown: { paymentType: string; label?: string; amount: number }[],
  ) {
    return this.prisma.$transaction(async (tx) => {
      const stay = await tx.stay.create({
        data: { ...stayData, status: 'RESERVED' },
      });
      if (depositAmount > 0) {
        await tx.deposit.create({
          data: { stayId: stay.stayId, amount: depositAmount },
        });
      }
      for (const line of breakdown) {
        if (line.amount <= 0) continue;
        await tx.payment.create({
          data: {
            stayId: stay.stayId,
            amount: line.amount,
            paidAmount: 0,
            paymentType: line.paymentType,
            status: 'PENDING',
            reference: line.label?.trim() || null,
          },
        });
      }
      return stay;
    });
  }

  findReservedCheckin(userId: string, propertyId: string, roomId: string) {
    return this.prisma.stay.findFirst({
      where: { userId, propertyId, roomId, status: 'RESERVED' },
    });
  }

  refreshReservedStay(
    stayId: string,
    depositAmount: number,
    breakdown: { paymentType: string; label?: string; amount: number }[],
  ) {
    return this.prisma.$transaction(async (tx) => {
      const stay = await tx.stay.findUnique({ where: { stayId } });
      if (!stay || stay.status !== 'RESERVED') {
        throw new NotFoundException('Pending check-in not found');
      }

      await tx.payment.deleteMany({ where: { stayId } });
      await tx.deposit.deleteMany({ where: { stayId } });

      if (depositAmount > 0) {
        await tx.deposit.create({
          data: { stayId, amount: depositAmount },
        });
      }

      for (const line of breakdown) {
        if (line.amount <= 0) continue;
        await tx.payment.create({
          data: {
            stayId,
            amount: line.amount,
            paidAmount: 0,
            paymentType: line.paymentType,
            status: 'PENDING',
            reference: line.label?.trim() || null,
          },
        });
      }

      return stay;
    });
  }

  cancelReservedStaysForUser(userId: string, exceptStayId?: string) {
    return this.prisma.stay.deleteMany({
      where: {
        userId,
        status: 'RESERVED',
        ...(exceptStayId ? { stayId: { not: exceptStayId } } : {}),
      },
    });
  }

  activateReservedStay(stayId: string, meta: CheckinMeta, monthlyRent?: number) {
    return this.prisma.$transaction(async (tx) => {
      const stay = await tx.stay.findUnique({ where: { stayId } });
      if (!stay) throw new NotFoundException('Stay not found');

      const updated = await tx.stay.update({
        where: { stayId },
        data: { status: 'ACTIVE' },
      });

      const pending = await tx.payment.findMany({
        where: { stayId, status: { in: ['PENDING', 'PARTIAL'] } },
      });
      const now = new Date();
      for (const p of pending) {
        const total = Number(p.amount);
        await tx.payment.update({
          where: { paymentId: p.paymentId },
          data: {
            paidAmount: total,
            status: 'PAID',
            paidAt: now,
            reference: p.reference ?? 'CHECKIN_QR',
          },
        });
      }

      await tx.activeStayStatus.upsert({
        where: { userId: stay.userId },
        create: {
          userId: stay.userId,
          activeStay: true,
          currentStayId: stay.stayId,
          currentPropertyId: stay.propertyId,
          currentRoomId: stay.roomId,
          checkinDate: stay.checkinAt,
        },
        update: {
          activeStay: true,
          currentStayId: stay.stayId,
          currentPropertyId: stay.propertyId,
          currentRoomId: stay.roomId,
          checkinDate: stay.checkinAt,
          checkoutStage: 'NONE',
        },
      });

      await tx.occupancy.create({
        data: {
          propertyId: meta.propertyId,
          roomId: meta.roomId,
          stayId: stay.stayId,
          userId: meta.userId,
          occupiedFrom: stay.checkinAt,
          isActive: true,
        },
      });

      if (meta.bedId) {
        await tx.bed.update({
          where: { bedId: meta.bedId },
          data: { status: 'OCCUPIED' },
        });
      }

      if (monthlyRent && monthlyRent > 0) {
        await tx.payment.create({
          data: {
            stayId,
            amount: monthlyRent,
            paidAmount: 0,
            paymentType: 'RENT',
            status: 'PENDING',
            dueAt: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 5),
          },
        });
      }

      return updated;
    });
  }

  createStay(stayData: Prisma.StayCreateInput, depositAmount: number, meta: CheckinMeta) {
    return this.prisma.$transaction(async (tx) => {
      const stay = await tx.stay.create({ data: stayData });
      await tx.deposit.create({
        data: { stayId: stay.stayId, amount: depositAmount },
      });
      await tx.activeStayStatus.upsert({
        where: { userId: stay.userId },
        create: {
          userId: stay.userId,
          activeStay: true,
          currentStayId: stay.stayId,
          currentPropertyId: stay.propertyId,
          currentRoomId: stay.roomId,
          checkinDate: stay.checkinAt,
        },
        update: {
          activeStay: true,
          currentStayId: stay.stayId,
          currentPropertyId: stay.propertyId,
          currentRoomId: stay.roomId,
          checkinDate: stay.checkinAt,
          checkoutStage: 'NONE',
        },
      });
      await tx.occupancy.create({
        data: {
          propertyId: meta.propertyId,
          roomId: meta.roomId,
          stayId: stay.stayId,
          userId: meta.userId,
          occupiedFrom: stay.checkinAt,
          isActive: true,
        },
      });
      if (meta.bedId) {
        await tx.bed.update({
          where: { bedId: meta.bedId },
          data: { status: 'OCCUPIED' },
        });
      }
      return stay;
    });
  }

  findStay(stayId: string) {
    return this.prisma.stay.findUnique({ where: { stayId } });
  }

  updateStay(stayId: string, data: Prisma.StayUpdateInput) {
    return this.prisma.stay.update({ where: { stayId }, data });
  }

  requestCheckout(stayId: string) {
    return this.prisma.$transaction(async (tx) => {
      const stay = await tx.stay.findUnique({ where: { stayId } });
      if (!stay) throw new NotFoundException('Stay not found');
      await tx.activeStayStatus.update({
        where: { userId: stay.userId },
        data: { checkoutStage: 'REQUESTED' },
      });
      return tx.stay.update({
        where: { stayId },
        data: {
          status: 'CHECKOUT_PENDING',
          checkoutStage: 'REQUESTED',
          checkoutRequestedAt: new Date(),
        },
      });
    });
  }

  completeCheckout(
    stayId: string,
    options?: { completedAt?: Date; notes?: string },
    txClient?: Prisma.TransactionClient,
  ) {
    const run = async (tx: Prisma.TransactionClient) => {
      const stay = await tx.stay.findUnique({ where: { stayId } });
      if (!stay) throw new NotFoundException('Stay not found');
      const now = options?.completedAt ?? new Date();

      await tx.activeStayStatus.update({
        where: { userId: stay.userId },
        data: {
          activeStay: false,
          currentStayId: null,
          currentPropertyId: null,
          currentRoomId: null,
          checkoutStage: 'COMPLETED',
        },
      });
      await tx.occupancy.updateMany({
        where: { stayId, isActive: true },
        data: { isActive: false, occupiedUntil: now },
      });
      if (stay.bedId) {
        await tx.bed.update({
          where: { bedId: stay.bedId },
          data: { status: 'AVAILABLE' },
        });
      }
      return tx.stay.update({
        where: { stayId },
        data: {
          status: 'COMPLETED',
          checkoutStage: 'COMPLETED',
          checkoutCompletedAt: now,
          ...(options?.notes !== undefined ? { notes: options.notes || null } : {}),
        },
      });
    };

    if (txClient) return run(txClient);
    return this.prisma.$transaction(run);
  }

  findMany(filters: {
    propertyId?: string;
    status?: string;
    userId?: string;
    ownerId?: string;
  }) {
    const where: Prisma.StayWhereInput = {};
    if (filters.propertyId) where.propertyId = filters.propertyId;
    if (filters.status) where.status = filters.status as Prisma.EnumStayStatusFilter['equals'];
    if (filters.userId) where.userId = filters.userId;
    if (filters.ownerId) where.property = { ownerId: filters.ownerId };
    return this.prisma.stay.findMany({
      where,
      include: {
        user: { select: { userId: true, fullName: true, phone: true, email: true } },
        property: {
          select: {
            propertyId: true,
            propertyName: true,
            propertyType: true,
            city: true,
            state: true,
            address: true,
            ownerId: true,
          },
        },
        room: { select: { roomId: true, roomNumber: true, monthlyRent: true } },
      },
      orderBy: { checkinAt: 'desc' },
    });
  }

  findStayDetail(stayId: string) {
    return this.prisma.stay.findUnique({
      where: { stayId },
      include: {
        user: { select: { userId: true, fullName: true, phone: true, email: true } },
        property: {
          select: {
            propertyId: true,
            propertyName: true,
            propertyType: true,
            city: true,
            state: true,
            address: true,
          },
        },
        room: { select: { roomId: true, roomNumber: true, monthlyRent: true } },
        payments: { orderBy: { createdAt: 'desc' }, take: 20 },
        deposit: true,
      },
    });
  }
}
