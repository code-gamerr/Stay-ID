import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';
import {
  computeCheckoutSettlement,
  defaultOwnerBillingPolicy,
} from '../checkout-settlement';

@Injectable()
export class CheckoutSettlementService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettlement(stayId: string, checkoutAtIso: string, user: AuthUser, depositDeductions?: number) {
    const checkoutAt = new Date(checkoutAtIso);
    if (Number.isNaN(checkoutAt.getTime())) {
      throw new BadRequestException('Invalid check-out date and time');
    }

    const stay = await this.prisma.stay.findUnique({
      where: { stayId },
      include: {
        property: {
          select: {
            ownerId: true,
            owner: { include: { settings: true } },
          },
        },
        payments: { orderBy: { createdAt: 'asc' } },
        deposit: true,
      },
    });
    if (!stay) throw new NotFoundException('Stay not found');
    if (!isAdmin(user) && user.ownerId && stay.property.ownerId !== user.ownerId) {
      throw new ForbiddenException('Stay not accessible');
    }

    if (checkoutAt.getTime() > Date.now() + 60_000) {
      throw new BadRequestException('Check-out time cannot be in the future');
    }
    if (checkoutAt.getTime() < stay.checkinAt.getTime()) {
      throw new BadRequestException('Check-out time cannot be before check-in');
    }

    const policy = defaultOwnerBillingPolicy(stay.property.owner.settings);
    const deposit = stay.deposit
      ? {
          amount: Number(stay.deposit.amount),
          deductions: Number(stay.deposit.deductions),
          status: stay.deposit.status,
        }
      : null;

    return computeCheckoutSettlement({
      checkoutAt,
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
      depositDeductionsOverride: depositDeductions,
    });
  }
}
