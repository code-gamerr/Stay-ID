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

  completeCheckout(stayId: string) {
    return this.prisma.$transaction(async (tx) => {
      const stay = await tx.stay.findUnique({ where: { stayId } });
      if (!stay) throw new NotFoundException('Stay not found');
      const now = new Date();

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
        },
      });
    });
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
        property: { select: { propertyId: true, propertyName: true } },
        room: { select: { roomId: true, roomNumber: true } },
      },
      orderBy: { checkinAt: 'desc' },
    });
  }

  findStayDetail(stayId: string) {
    return this.prisma.stay.findUnique({
      where: { stayId },
      include: {
        user: { select: { userId: true, fullName: true, phone: true, email: true } },
        property: { select: { propertyId: true, propertyName: true } },
        room: { select: { roomId: true, roomNumber: true } },
        payments: { orderBy: { createdAt: 'desc' }, take: 20 },
        deposit: true,
      },
    });
  }
}
