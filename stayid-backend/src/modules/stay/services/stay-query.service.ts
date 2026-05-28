import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';
import { PrismaService } from '../../../database/prisma.service';
import { StayRepository } from '../repositories/stay.repository';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { UpdatePaymentDto } from '../dto/update-payment.dto';

@Injectable()
export class StayQueryService {
  constructor(
    private readonly stays: StayRepository,
    private readonly prisma: PrismaService,
  ) {}

  async assertStayAccess(stayId: string, user: AuthUser) {
    await this.detail(stayId, user);
  }

  list(filters: { propertyId?: string; status?: string; userId?: string; ownerId?: string }) {
    return this.stays.findMany(filters).then((rows) =>
      rows.map((s) => ({
        stay_id: s.stayId,
        user_id: s.userId,
        full_name: s.user.fullName,
        phone: s.user.phone,
        email: s.user.email,
        property_id: s.propertyId,
        property_name: s.property.propertyName,
        room_id: s.roomId,
        room_number: s.room.roomNumber,
        status: s.status,
        checkin_at: s.checkinAt,
        checkout_stage: s.checkoutStage,
        checkout_requested_at: s.checkoutRequestedAt,
      })),
    );
  }

  async detail(stayId: string, user?: AuthUser) {
    const stay = await this.stays.findStayDetail(stayId);
    if (!stay) throw new NotFoundException('Stay not found');
    if (user && !isAdmin(user) && user.ownerId) {
      const property = await this.prisma.property.findUnique({
        where: { propertyId: stay.propertyId },
        select: { ownerId: true },
      });
      if (property?.ownerId !== user.ownerId) {
        throw new ForbiddenException('Stay not accessible');
      }
    }
    return {
      stay_id: stay.stayId,
      user_id: stay.userId,
      full_name: stay.user.fullName,
      phone: stay.user.phone,
      email: stay.user.email,
      property_id: stay.propertyId,
      property_name: stay.property.propertyName,
      room_id: stay.roomId,
      room_number: stay.room.roomNumber,
      status: stay.status,
      checkin_at: stay.checkinAt,
      checkout_stage: stay.checkoutStage,
      checkout_requested_at: stay.checkoutRequestedAt,
      checkout_completed_at: stay.checkoutCompletedAt,
      payments: stay.payments.map((p) => ({
        payment_id: p.paymentId,
        amount: Number(p.amount),
        payment_type: p.paymentType,
        status: p.status,
        due_at: p.dueAt,
        paid_at: p.paidAt,
        reference: p.reference,
      })),
      deposit: stay.deposit
        ? {
            amount: Number(stay.deposit.amount),
            status: stay.deposit.status,
            deductions: Number(stay.deposit.deductions),
          }
        : null,
    };
  }

  listPayments(propertyId?: string, ownerId?: string) {
    const stayFilter =
      propertyId || ownerId
        ? {
            ...(propertyId ? { propertyId } : {}),
            ...(ownerId ? { property: { ownerId } } : {}),
          }
        : undefined;
    return this.prisma.payment.findMany({
      where: stayFilter ? { stay: stayFilter } : undefined,
      include: {
        stay: {
          include: {
            user: { select: { fullName: true } },
            room: { select: { roomNumber: true } },
            property: { select: { propertyName: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }).then((rows) =>
      rows.map((p) => ({
        payment_id: p.paymentId,
        stay_id: p.stayId,
        tenant: p.stay.user.fullName,
        property_name: p.stay.property.propertyName,
        room: p.stay.room.roomNumber,
        payment_type: p.paymentType,
        amount: Number(p.amount),
        status: p.status,
        due_at: p.dueAt,
        paid_at: p.paidAt,
        reference: p.reference,
      })),
    );
  }

  async createPayment(dto: CreatePaymentDto, ownerId?: string) {
    if (ownerId) {
      const stay = await this.prisma.stay.findUnique({
        where: { stayId: dto.stayId },
        select: { property: { select: { ownerId: true } } },
      });
      if (!stay || stay.property.ownerId !== ownerId) {
        throw new ForbiddenException('Cannot create payment for this stay');
      }
    }
    const payment = await this.prisma.payment.create({
      data: {
        stay: { connect: { stayId: dto.stayId } },
        amount: dto.amount,
        paymentType: dto.paymentType,
        status: dto.status ?? 'PENDING',
        dueAt: dto.dueAt ? new Date(dto.dueAt) : undefined,
        reference: dto.reference,
      },
      include: {
        stay: {
          include: {
            user: { select: { fullName: true } },
            room: { select: { roomNumber: true } },
            property: { select: { propertyName: true } },
          },
        },
      },
    });
    return {
      payment_id: payment.paymentId,
      stay_id: payment.stayId,
      tenant: payment.stay.user.fullName,
      property_name: payment.stay.property.propertyName,
      room: payment.stay.room.roomNumber,
      payment_type: payment.paymentType,
      amount: Number(payment.amount),
      status: payment.status,
      due_at: payment.dueAt,
      paid_at: payment.paidAt,
      reference: payment.reference,
    };
  }

  async updatePayment(paymentId: string, dto: UpdatePaymentDto, ownerId?: string) {
    const existing = await this.prisma.payment.findUnique({
      where: { paymentId },
      select: { stay: { select: { property: { select: { ownerId: true } } } } },
    });
    if (!existing) throw new NotFoundException('Payment not found');
    if (ownerId && existing.stay.property.ownerId !== ownerId) {
      throw new ForbiddenException('Cannot update this payment');
    }
    return this.prisma.payment.update({
      where: { paymentId },
      data: {
        status: dto.status,
        paidAt: dto.paidAt ? new Date(dto.paidAt) : undefined,
        reference: dto.reference,
      },
    });
  }
}
