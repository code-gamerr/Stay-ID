import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  effectivePaidAmount,
  pendingPaymentAmount,
} from '../payment-amounts';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';
import { PrismaService } from '../../../database/prisma.service';
import { propertyTypeLabel } from '../../property/property-type-label';
import { StayRepository } from '../repositories/stay.repository';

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
}
