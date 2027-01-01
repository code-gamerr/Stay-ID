import { lockCurrentStay, lockStayPayments } from '../checkout-transition';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { StayRepository } from '../repositories/stay.repository';
import { AuditService } from '../../../shared/audit/audit.service';
import { NotificationDispatchService } from '../../../shared/notifications/notification-dispatch.service';
import { TenantLifecycleService } from '../../tenant/services/tenant-lifecycle.service';
import type { CompleteCheckoutDto } from '../dto/complete-checkout.dto';
import type { SubmitOwnerFeedbackDto } from '../dto/complete-checkout.dto';
import {
  computeCheckoutSettlement,
  defaultOwnerBillingPolicy,
  paymentIdsToWaiveOnComplete,
} from '../checkout-settlement';

@Injectable()
export class CheckoutService {
  constructor(
    private readonly repo: StayRepository,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationDispatchService,
    private readonly tenantLifecycle: TenantLifecycleService,
  ) {}

  async requestCheckout(stayId: string, actorAuthUserId?: string) {
    const stay = await this.repo.findStay(stayId);
    if (!stay) throw new NotFoundException('Stay not found');
    const updated = await this.repo.requestCheckout(stayId);
    await this.audit.log({
      actorAuthUserId,
      action: 'stay.checkout.request',
      resourceType: 'stay',
      resourceId: stayId,
    });
    return updated;
  }

  async completeCheckout(
    stayId: string,
    dto: CompleteCheckoutDto,
    ownerId: string | undefined,
    actorAuthUserId?: string,
  ) {
    const { stay, updated } = await this.prisma.$transaction(async (tx) => {
      await lockCurrentStay(tx, stayId);
      await lockStayPayments(tx, stayId);
      const stay = await tx.stay.findUnique({
        where: { stayId },
        include: {
          property: {
            select: {
              ownerId: true,
              propertyName: true,
              owner: { include: { settings: true } },
            },
          },
          ownerFeedback: true,
          payments: true,
          deposit: true,
        },
      });
      if (!stay) throw new NotFoundException('Stay not found');
      if (ownerId && stay.property.ownerId !== ownerId) {
        throw new ForbiddenException('Cannot complete checkout for this stay');
      }
      if (stay.ownerFeedback) {
        throw new BadRequestException('Feedback was already submitted for this stay');
      }
      if (!['ACTIVE', 'CHECKOUT_PENDING'].includes(stay.status)) {
        throw new BadRequestException('Stay is not eligible for checkout');
      }

      const completedAt = dto.checkout_at ? new Date(dto.checkout_at) : new Date();
      if (Number.isNaN(completedAt.getTime())) {
        throw new BadRequestException('Invalid check-out date and time');
      }
      const now = new Date();
      if (completedAt.getTime() > now.getTime() + 60_000) {
        throw new BadRequestException('Check-out time cannot be in the future');
      }
      if (completedAt.getTime() < stay.checkinAt.getTime()) {
        throw new BadRequestException('Check-out time cannot be before check-in');
      }

      const notes = dto.notes?.trim() || undefined;

      const policy = defaultOwnerBillingPolicy(stay.property.owner.settings);
      const deposit = stay.deposit
        ? {
            amount: Number(stay.deposit.amount),
            deductions: Number(stay.deposit.deductions),
            status: stay.deposit.status,
          }
        : null;
      const settlement = computeCheckoutSettlement({
        checkoutAt: completedAt,
        payments: stay.payments.map((p) => ({
          paymentId: p.paymentId,
          paymentType: p.paymentType,
          amount: p.amount,
          paidAmount: p.paidAmount,
          status: p.status,
          dueAt: p.dueAt,
        })),
        deposit,
        policy,
        depositDeductionsOverride: dto.deposit_deductions,
      });
      const waiveIds = paymentIdsToWaiveOnComplete(settlement);

      await tx.stayOwnerFeedback.create({
        data: {
          stayId,
          ownerId: ownerId ?? stay.property.ownerId,
          rating: dto.rating,
          comments: dto.comments.trim(),
          tags: dto.tags ?? [],
        },
      });

      if (waiveIds.length > 0) {
        await tx.payment.updateMany({
          where: { paymentId: { in: waiveIds } },
          data: { status: 'WAIVED', reference: 'CHECKOUT_RENT_WAIVED' },
        });
      }

      if (stay.deposit && dto.deposit_deductions != null) {
        await tx.deposit.update({
          where: { stayId },
          data: { deductions: dto.deposit_deductions },
        });
      }

      const updated = await this.repo.completeCheckout(stayId, { completedAt, notes }, tx);
      return { stay, updated };
    });

    await this.audit.log({
      actorAuthUserId,
      action: 'stay.checkout.complete',
      resourceType: 'stay',
      resourceId: stayId,
      afterState: { rating: dto.rating },
    });

    const ownerIdForNotify = ownerId ?? stay.property.ownerId;
    if (await this.notifications.shouldNotify(ownerIdForNotify, 'checkout')) {
      const tenant = await this.prisma.user.findUnique({
        where: { userId: stay.userId },
        select: { fullName: true },
      });
      await this.notifications.dispatch({
        ownerId: ownerIdForNotify,
        trigger: 'CHECKOUT',
        title: 'Check-out completed',
        body: `${tenant?.fullName ?? 'Tenant'} checked out.`,
        userId: stay.userId,
        stayId,
      });
    }

    await this.prisma.tenantInAppNotification.create({
      data: {
        userId: stay.userId,
        title: `Check-out from ${stay.property.propertyName}`,
        body: 'Please rate your stay out of 10. Your feedback is linked to this property for nexStayIn quality monitoring.',
        payload: {
          type: 'checkout_feedback',
          stayId,
          propertyId: stay.propertyId,
          propertyName: stay.property.propertyName,
          feedbackRequired: true,
        },
      },
    });

    await this.tenantLifecycle.handleCheckoutCompleted(stayId);

    return updated;
  }

  async submitOwnerFeedback(
    stayId: string,
    dto: SubmitOwnerFeedbackDto,
    ownerId: string,
    actorAuthUserId?: string,
  ) {
    const stay = await this.prisma.stay.findUnique({
      where: { stayId },
      include: { property: { select: { ownerId: true } }, ownerFeedback: true },
    });
    if (!stay) throw new NotFoundException('Stay not found');
    if (stay.property.ownerId !== ownerId) {
      throw new ForbiddenException('Cannot submit feedback for this stay');
    }
    if (stay.status !== 'COMPLETED') {
      throw new BadRequestException('Feedback can only be added after checkout is completed');
    }
    if (stay.ownerFeedback) {
      throw new BadRequestException('Feedback already submitted for this stay');
    }

    const feedback = await this.prisma.stayOwnerFeedback.create({
      data: {
        stayId,
        ownerId,
        rating: dto.rating,
        comments: dto.comments.trim(),
        tags: dto.tags ?? [],
      },
    });

    await this.audit.log({
      actorAuthUserId,
      action: 'stay.owner_feedback.created',
      resourceType: 'stay',
      resourceId: stayId,
      afterState: { rating: dto.rating },
    });

    return {
      stay_id: stayId,
      rating: feedback.rating,
      comments: feedback.comments,
      tags: feedback.tags,
      created_at: feedback.createdAt,
    };
  }
}
