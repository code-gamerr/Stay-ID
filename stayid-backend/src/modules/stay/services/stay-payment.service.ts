import type { Prisma } from '@prisma/client';
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  effectivePaidAmount,
  pendingPaymentAmount,
  resolvePaymentStatus,
} from '../payment-amounts';
import { PrismaService } from '../../../database/prisma.service';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { UpdatePaymentDto } from '../dto/update-payment.dto';
import { NotificationDispatchService } from '../../../shared/notifications/notification-dispatch.service';

const paymentDetails = {
  stay: {
    include: {
      user: { select: { userId: true, fullName: true } },
      room: { select: { roomNumber: true } },
      property: { select: { propertyName: true } },
    },
  },
} satisfies Prisma.PaymentInclude;

function paymentResponse(payment: Prisma.PaymentGetPayload<{ include: typeof paymentDetails }>) {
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

@Injectable()
export class StayPaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationDispatchService,
  ) {}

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
      include: paymentDetails,
      orderBy: { createdAt: 'desc' },
      take: 100,
    }).then((rows) => {
      const mapped = rows.map((payment) => ({
        ...paymentResponse(payment),
        property_id: payment.stay.propertyId,
      }));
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
      include: paymentDetails,
    });
    return paymentResponse(payment);
  }

  async updatePayment(paymentId: string, dto: UpdatePaymentDto, ownerId?: string) {
    const { existing, updated } = await this.prisma.$transaction(async (tx) => {
      // Serialize partial receipts before computing the remaining balance.
      await tx.$queryRaw`SELECT payment_id FROM stay.payments WHERE payment_id = ${paymentId}::uuid FOR UPDATE`;
      const existing = await tx.payment.findUnique({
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

      const updated = await tx.payment.update({
        where: { paymentId },
        data: {
          paidAmount,
          status,
          paidAt,
          reference,
        },
        include: paymentDetails,
      });

      return { existing, updated };
    });

    if (dto.amountReceived != null && dto.amountReceived > 0) {
      const ownerIdNotify = existing.stay.property.ownerId;
      if (await this.notifications.shouldNotify(ownerIdNotify, 'payment')) {
        await this.notifications.dispatch({
          ownerId: ownerIdNotify,
          trigger: 'PAYMENT_CONFIRMED',
          title: updated.status === 'PAID' ? 'Payment received' : 'Partial payment recorded',
          body: `${updated.stay.user.fullName} paid ₹${dto.amountReceived.toLocaleString('en-IN')} at ${existing.stay.property.propertyName}.`,
          userId: existing.stay.userId,
          stayId: updated.stayId,
        });
      }
    }

    return paymentResponse(updated);
  }
}
