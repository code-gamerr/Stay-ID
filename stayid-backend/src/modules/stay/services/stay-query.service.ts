import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  effectivePaidAmount,
  pendingPaymentAmount,
  resolvePaymentStatus,
} from '../payment-amounts';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';
import { PrismaService } from '../../../database/prisma.service';
import { propertyTypeLabel } from '../../property/property-type-label';
import { StayRepository } from '../repositories/stay.repository';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { UpdatePaymentDto } from '../dto/update-payment.dto';
import { NotificationDispatchService } from '../../../shared/notifications/notification-dispatch.service';

@Injectable()
export class StayQueryService {
  constructor(
    private readonly stays: StayRepository,
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationDispatchService,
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
        property_type: s.property.propertyType,
        property_type_label: propertyTypeLabel(s.property.propertyType),
        city: s.property.city,
        state: s.property.state,
        address: s.property.address,
        room_id: s.roomId,
        room_number: s.room.roomNumber,
        monthly_rent: Number(s.room.monthlyRent),
        status: s.status,
        checkin_at: s.checkinAt,
        checkout_completed_at: s.checkoutCompletedAt,
        checkout_stage: s.checkoutStage,
        checkout_requested_at: s.checkoutRequestedAt,
        is_your_property: filters.ownerId ? s.property.ownerId === filters.ownerId : undefined,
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
      property_type: stay.property.propertyType,
      property_type_label: propertyTypeLabel(stay.property.propertyType),
      city: stay.property.city,
      state: stay.property.state,
      address: stay.property.address,
      room_id: stay.roomId,
      room_number: stay.room.roomNumber,
      status: stay.status,
      checkin_at: stay.checkinAt,
      checkout_stage: stay.checkoutStage,
      checkout_requested_at: stay.checkoutRequestedAt,
      checkout_completed_at: stay.checkoutCompletedAt,
      payments: stay.payments.map((p) => {
        const amount = Number(p.amount);
        const paid_amount = effectivePaidAmount(p);
        return {
          payment_id: p.paymentId,
          amount,
          paid_amount,
          pending_amount: pendingPaymentAmount(p),
          payment_type: p.paymentType,
          status: p.status,
          due_at: p.dueAt,
          paid_at: p.paidAt,
          reference: p.reference,
        };
      }),
      deposit: stay.deposit
        ? {
            amount: Number(stay.deposit.amount),
            status: stay.deposit.status,
            deductions: Number(stay.deposit.deductions),
          }
        : null,
    };
  }

  listPayments(
    propertyId?: string,
    ownerId?: string,
    paidStatus?: 'paid' | 'unpaid' | 'partial' | 'overdue',
  ) {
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
            user: { select: { userId: true, fullName: true } },
            room: { select: { roomNumber: true } },
            property: { select: { propertyName: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }).then((rows) => {
      const mapped = rows.map((p) => {
        const amount = Number(p.amount);
        const paid_amount = effectivePaidAmount(p);
        const pending_amount = pendingPaymentAmount(p);
        return {
          payment_id: p.paymentId,
          stay_id: p.stayId,
          user_id: p.stay.user.userId,
          tenant: p.stay.user.fullName,
          property_id: p.stay.propertyId,
          property_name: p.stay.property.propertyName,
          room: p.stay.room.roomNumber,
          payment_type: p.paymentType,
          amount,
          paid_amount,
          pending_amount,
          status: p.status,
          due_at: p.dueAt,
          paid_at: p.paidAt,
          reference: p.reference,
        };
      });
      if (paidStatus === 'paid') {
        return mapped.filter((p) => p.pending_amount <= 0.001);
      }
      if (paidStatus === 'unpaid') {
        return mapped.filter(
          (p) => p.pending_amount > 0.001 && p.status !== 'WAIVED' && p.status !== 'PARTIAL',
        );
      }
      if (paidStatus === 'partial') {
        return mapped.filter(
          (p) => p.pending_amount > 0.001 && (p.status === 'PARTIAL' || (p.paid_amount > 0.001 && p.pending_amount > 0.001)),
        );
      }
      if (paidStatus === 'overdue') {
        const now = Date.now();
        return mapped.filter(
          (p) =>
            p.pending_amount > 0.001 &&
            p.status !== 'WAIVED' &&
            p.due_at &&
            new Date(p.due_at).getTime() < now,
        );
      }
      return mapped;
    });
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
        paidAmount: 0,
        paymentType: dto.paymentType,
        status: dto.status ?? 'PENDING',
        dueAt: dto.dueAt ? new Date(dto.dueAt) : undefined,
        reference: dto.reference,
      },
      include: {
        stay: {
          include: {
            user: { select: { userId: true, fullName: true } },
            room: { select: { roomNumber: true } },
            property: { select: { propertyName: true } },
          },
        },
      },
    });
    const amount = Number(payment.amount);
    const paid_amount = effectivePaidAmount(payment);
    return {
      payment_id: payment.paymentId,
      stay_id: payment.stayId,
      user_id: payment.stay.user.userId,
      tenant: payment.stay.user.fullName,
      property_name: payment.stay.property.propertyName,
      room: payment.stay.room.roomNumber,
      payment_type: payment.paymentType,
      amount,
      paid_amount,
      pending_amount: pendingPaymentAmount(payment),
      status: payment.status,
      due_at: payment.dueAt,
      paid_at: payment.paidAt,
      reference: payment.reference,
    };
  }

  async updatePayment(paymentId: string, dto: UpdatePaymentDto, ownerId?: string) {
    const existing = await this.prisma.payment.findUnique({
      where: { paymentId },
      include: {
        stay: {
          select: {
            userId: true,
            property: { select: { ownerId: true, propertyName: true } },
          },
        },
      },
    });
    if (!existing) throw new NotFoundException('Payment not found');
    if (ownerId && existing.stay.property.ownerId !== ownerId) {
      throw new ForbiddenException('Cannot update this payment');
    }

    const total = Number(existing.amount);
    let paidAmount = effectivePaidAmount(existing);
    let status = existing.status;
    let reference = existing.reference;
    let paidAt = existing.paidAt;

    if (dto.amountReceived != null) {
      const pending = pendingPaymentAmount(existing);
      if (dto.amountReceived > pending + 0.001) {
        throw new BadRequestException(
          `Amount received (₹${dto.amountReceived}) exceeds pending balance (₹${pending})`,
        );
      }
      paidAmount = Math.min(total, paidAmount + dto.amountReceived);
      status = resolvePaymentStatus(total, paidAmount);
      if (dto.reference) {
        reference = reference ? `${reference} | ${dto.reference}` : dto.reference;
      }
      paidAt = dto.paidAt ? new Date(dto.paidAt) : new Date();
    } else {
      if (dto.status) status = dto.status;
      if (dto.status === 'PAID' && paidAmount < total) {
        paidAmount = total;
      }
      if (dto.reference !== undefined) reference = dto.reference;
      if (dto.paidAt) paidAt = new Date(dto.paidAt);
    }

    const updated = await this.prisma.payment.update({
      where: { paymentId },
      data: {
        paidAmount,
        status,
        paidAt,
        reference,
      },
      include: {
        stay: {
          include: {
            user: { select: { userId: true, fullName: true } },
            room: { select: { roomNumber: true } },
            property: { select: { propertyName: true } },
          },
        },
      },
    });

    const amount = Number(updated.amount);
    const paid_amount = effectivePaidAmount(updated);

    if (dto.amountReceived != null && dto.amountReceived > 0) {
      const ownerIdNotify = existing.stay.property.ownerId;
      if (await this.notifications.shouldNotify(ownerIdNotify, 'payment')) {
        const tenant = await this.prisma.user.findUnique({
          where: { userId: existing.stay.userId },
          select: { fullName: true },
        });
        await this.notifications.dispatch({
          ownerId: ownerIdNotify,
          trigger: 'PAYMENT_CONFIRMED',
          title: status === 'PAID' ? 'Payment received' : 'Partial payment recorded',
          body: `${tenant?.fullName ?? 'Tenant'} paid ₹${dto.amountReceived.toLocaleString('en-IN')} at ${existing.stay.property.propertyName}.`,
          userId: existing.stay.userId,
          stayId: updated.stayId,
        });
      }
    }

    return {
      payment_id: updated.paymentId,
      stay_id: updated.stayId,
      user_id: updated.stay.user.userId,
      tenant: updated.stay.user.fullName,
      property_name: updated.stay.property.propertyName,
      room: updated.stay.room.roomNumber,
      payment_type: updated.paymentType,
      amount,
      paid_amount,
      pending_amount: pendingPaymentAmount(updated),
      status: updated.status,
      due_at: updated.dueAt,
      paid_at: updated.paidAt,
      reference: updated.reference,
    };
  }
}
