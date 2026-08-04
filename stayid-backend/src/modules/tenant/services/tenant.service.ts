import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { IdentityService } from '../../identity/services/identity.service';
import { PaymentService } from '../../signup/services/payment.service';
import { paymentTypeLabel } from '../../stay/payment-type-label';
import {
  effectivePaidAmount,
  pendingPaymentAmount,
  resolvePaymentStatus,
} from '../../stay/payment-amounts';
import { TenantCreateComplaintDto } from '../dto/tenant-complaint.dto';
import { TenantComplaintFeedbackDto } from '../dto/tenant-complaint-feedback.dto';
import { TenantCheckoutFeedbackDto } from '../dto/tenant-checkout-feedback.dto';
import {
  TenantCreateMaintenanceDto,
  TenantCreateSupportCaseDto,
} from '../dto/tenant-operations.dto';
import { NotificationDispatchService } from '../../../shared/notifications/notification-dispatch.service';

@Injectable()
export class TenantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly identity: IdentityService,
    private readonly payment: PaymentService,
    private readonly notifications: NotificationDispatchService,
  ) {}

  async resolveContext(authUserId: string) {
    const auth = await this.prisma.usersAuth.findUnique({
      where: { authUserId },
      include: { userRoles: { include: { role: true } } },
    });
    if (!auth?.isActive || !auth.identityUserId) {
      throw new ForbiddenException('Tenant account is not linked to an identity profile');
    }
    const isTenant = auth.userRoles.some((r) => r.role.roleKey === 'TENANT');
    if (!isTenant) throw new ForbiddenException('Tenant access required');
    return { auth, identityUserId: auth.identityUserId };
  }

  async getMe(authUserId: string) {
    const { identityUserId, auth } = await this.resolveContext(authUserId);
    const summary = await this.identity.getSummary(identityUserId);
    const billing = await this.identity.getTenantPaymentSummary(identityUserId);
    const history = await this.identity.getAccommodationHistory(identityUserId);
    const depositSummary = await this.getDepositSummary(identityUserId);
    const ownerContact = await this.getOwnerContact(identityUserId);
    return {
      auth_user_id: auth.authUserId,
      identity_user_id: identityUserId,
      phone: auth.phone,
      pin_set: Boolean(auth.loginPinHash),
      profile: summary,
      billing_summary: {
        has_active_stay: billing.has_active_stay,
        active_stay: billing.active_stay,
        current_balance: billing.current_balance,
        next_month: billing.next_month,
        totals: billing.totals,
      },
      deposit_summary: depositSummary,
      owner_contact: ownerContact,
      stay_history: {
        total_stays: history.total_stays,
        history: history.history,
      },
    };
  }

  private async getOwnerContact(identityUserId: string) {
    const stay = await this.getActiveStay(identityUserId);
    if (!stay?.property?.ownerId) return null;
    const owner = await this.prisma.owner.findUnique({
      where: { ownerId: stay.property.ownerId },
      select: {
        ownerId: true,
        fullName: true,
        businessName: true,
        phone: true,
        supportPhone: true,
        email: true,
      },
    });
    if (!owner) return null;
    return {
      owner_id: owner.ownerId,
      full_name: owner.fullName,
      business_name: owner.businessName,
      phone: owner.supportPhone || owner.phone,
      support_phone: owner.supportPhone,
      email: owner.email,
    };
  }

  private async getActiveStay(identityUserId: string) {
    return this.prisma.stay.findFirst({
      where: {
        userId: identityUserId,
        status: { in: ['ACTIVE', 'CHECKOUT_PENDING'] },
      },
      orderBy: { checkinAt: 'desc' },
      include: {
        property: { select: { propertyId: true, propertyName: true, ownerId: true, city: true } },
        room: { select: { roomNumber: true, monthlyRent: true, depositAmount: true } },
        deposit: true,
      },
    });
  }

  private async getDepositSummary(identityUserId: string) {
    const stay = await this.getActiveStay(identityUserId);
    if (!stay?.deposit) return null;
    const held = Number(stay.deposit.amount);
    const deductions = Number(stay.deposit.deductions);
    const roomDeposit = Number(stay.room.depositAmount);
    return {
      stay_id: stay.stayId,
      property_name: stay.property.propertyName,
      amount_held: held,
      room_deposit_amount: roomDeposit,
      deductions,
      refundable_estimate: Math.max(0, held - deductions),
      status: stay.deposit.status,
    };
  }

  async getAccommodationHistory(authUserId: string) {
    const { identityUserId } = await this.resolveContext(authUserId);
    return this.identity.getAccommodationHistory(identityUserId);
  }

  async getPayments(authUserId: string) {
    const { identityUserId } = await this.resolveContext(authUserId);
    return this.identity.getTenantPaymentSummary(identityUserId);
  }

  async listComplaints(authUserId: string) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const rows = await this.listComplaintRows(identityUserId);
    return rows.map((c) => this.mapTenantComplaint(c));
  }

  private mapTenantComplaint(
    c: Awaited<ReturnType<typeof this.listComplaintRows>>[number],
  ) {
    const feedbackRequired =
      (c.status === 'RESOLVED' || c.status === 'CLOSED') && !c.propertyHouseFeedback;
    return {
      complaint_id: c.complaintId,
      title: c.title,
      description: c.description,
      status: c.status,
      priority: c.priority,
      category: c.category.label,
      property_name: c.property.propertyName,
      created_at: c.createdAt,
      latest_update: c.updates[0]?.message ?? null,
      feedback_required: feedbackRequired,
      feedback_submitted: Boolean(c.propertyHouseFeedback),
      house_feedback: c.propertyHouseFeedback
        ? {
            rating: c.propertyHouseFeedback.rating,
            comments: c.propertyHouseFeedback.comments,
            submitted_at: c.propertyHouseFeedback.createdAt,
          }
        : null,
    };
  }

  private listComplaintRows(identityUserId: string) {
    return this.prisma.complaint.findMany({
      where: { userId: identityUserId },
      include: {
        category: { select: { label: true, key: true } },
        property: { select: { propertyName: true } },
        propertyHouseFeedback: {
          select: { feedbackId: true, rating: true, comments: true, createdAt: true },
        },
        updates: {
          where: { actorId: { not: null } },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async submitComplaintFeedback(
    authUserId: string,
    complaintId: string,
    dto: TenantComplaintFeedbackDto,
  ) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const complaint = await this.prisma.complaint.findFirst({
      where: { complaintId, userId: identityUserId },
      include: { propertyHouseFeedback: true },
    });
    if (!complaint) throw new NotFoundException('Complaint not found');
    if (complaint.status !== 'RESOLVED' && complaint.status !== 'CLOSED') {
      throw new BadRequestException('Feedback is available after the complaint is resolved');
    }
    if (complaint.propertyHouseFeedback) {
      throw new BadRequestException('Feedback already submitted for this complaint');
    }

    const feedback = await this.prisma.propertyHouseFeedback.create({
      data: {
        complaintId,
        userId: identityUserId,
        ownerId: complaint.ownerId,
        propertyId: complaint.propertyId,
        stayId: complaint.stayId,
        rating: dto.rating,
        comments: dto.comments.trim(),
        tags: dto.tags ?? [],
      },
    });

    return {
      feedback_id: feedback.feedbackId,
      complaint_id: complaintId,
      rating: feedback.rating,
      comments: feedback.comments,
      tags: feedback.tags,
      created_at: feedback.createdAt,
    };
  }

  async listPendingCheckoutFeedback(authUserId: string) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const stays = await this.prisma.stay.findMany({
      where: {
        userId: identityUserId,
        status: 'COMPLETED',
        checkoutCompletedAt: { not: null },
        checkoutFeedback: null,
      },
      include: {
        property: { select: { propertyName: true, city: true } },
        room: { select: { roomNumber: true } },
      },
      orderBy: { checkoutCompletedAt: 'desc' },
      take: 10,
    });

    return stays.map((s) => ({
      stay_id: s.stayId,
      property_id: s.propertyId,
      property_name: s.property.propertyName,
      property_city: s.property.city,
      room_number: s.room?.roomNumber ?? null,
      checkin_at: s.checkinAt,
      checkout_completed_at: s.checkoutCompletedAt,
      feedback_required: true,
    }));
  }

  async submitCheckoutFeedback(
    authUserId: string,
    stayId: string,
    dto: TenantCheckoutFeedbackDto,
  ) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const stay = await this.prisma.stay.findFirst({
      where: { stayId, userId: identityUserId },
      include: { checkoutFeedback: true, property: { select: { ownerId: true } } },
    });
    if (!stay) throw new NotFoundException('Stay not found');
    if (stay.status !== 'COMPLETED') {
      throw new BadRequestException('Checkout feedback is available after check-out is completed');
    }
    if (stay.checkoutFeedback) {
      throw new BadRequestException('Feedback already submitted for this stay');
    }

    const feedback = await this.prisma.propertyCheckoutFeedback.create({
      data: {
        stayId,
        userId: identityUserId,
        ownerId: stay.property.ownerId,
        propertyId: stay.propertyId,
        overallRating: dto.overall_rating,
        cleanlinessRating: dto.cleanliness_rating,
        managementRating: dto.management_rating,
        wouldRecommendRating: dto.would_recommend_rating,
        comments: dto.comments?.trim() || null,
      },
    });

    return {
      feedback_id: feedback.feedbackId,
      stay_id: stayId,
      property_id: stay.propertyId,
      overall_rating: feedback.overallRating,
      cleanliness_rating: feedback.cleanlinessRating,
      management_rating: feedback.managementRating,
      would_recommend_rating: feedback.wouldRecommendRating,
      comments: feedback.comments,
      created_at: feedback.createdAt,
    };
  }

  async getComplaint(authUserId: string, complaintId: string) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const complaint = await this.prisma.complaint.findFirst({
      where: { complaintId, userId: identityUserId },
      include: {
        category: true,
        property: { select: { propertyName: true } },
        updates: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!complaint) throw new NotFoundException('Complaint not found');
    return {
      complaint_id: complaint.complaintId,
      title: complaint.title,
      description: complaint.description,
      status: complaint.status,
      priority: complaint.priority,
      category: complaint.category.label,
      property_name: complaint.property.propertyName,
      created_at: complaint.createdAt,
      updates: complaint.updates.map((u) => ({
        message: u.message,
        status_from: u.statusFrom,
        status_to: u.statusTo,
        created_at: u.createdAt,
      })),
    };
  }

  async createComplaint(authUserId: string, dto: TenantCreateComplaintDto) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const activeStay = await this.prisma.stay.findFirst({
      where: {
        userId: identityUserId,
        status: { in: ['ACTIVE', 'CHECKOUT_PENDING', 'RESERVED'] },
      },
      orderBy: { checkinAt: 'desc' },
      include: { property: { select: { ownerId: true, propertyId: true } }, room: true },
    });
    if (!activeStay) {
      throw new BadRequestException('You need an active stay to raise a complaint');
    }

    const category = await this.prisma.complaintCategory.findUnique({
      where: { categoryId: dto.categoryId },
    });
    if (!category?.isActive) throw new BadRequestException('Invalid complaint category');

    const complaint = await this.prisma.complaint.create({
      data: {
        ownerId: activeStay.property.ownerId,
        propertyId: activeStay.propertyId,
        roomId: activeStay.roomId,
        stayId: activeStay.stayId,
        userId: identityUserId,
        categoryId: dto.categoryId,
        title: dto.title.trim(),
        description: dto.description.trim(),
        status: 'OPEN',
      },
    });

    await this.prisma.complaintUpdate.create({
      data: {
        complaintId: complaint.complaintId,
        message: 'Complaint submitted by tenant.',
        statusTo: 'OPEN',
      },
    });

    return { complaint_id: complaint.complaintId, status: complaint.status };
  }

  async listComplaintCategories() {
    const rows = await this.prisma.complaintCategory.findMany({
      where: { isActive: true },
      orderBy: { label: 'asc' },
    });
    return rows.map((c) => ({
      category_id: c.categoryId,
      key: c.key,
      label: c.label,
      description: c.description,
    }));
  }

  async listAnnouncements(authUserId: string) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const now = new Date();
    const activeStays = await this.prisma.stay.findMany({
      where: {
        userId: identityUserId,
        status: { in: ['ACTIVE', 'CHECKOUT_PENDING'] },
      },
      select: { propertyId: true, property: { select: { ownerId: true, propertyName: true } } },
    });

    if (!activeStays.length) return [];

    const ownerIds = [...new Set(activeStays.map((s) => s.property.ownerId))];
    const propertyIds = activeStays.map((s) => s.propertyId);
    const propertyNameById = new Map(activeStays.map((s) => [s.propertyId, s.property.propertyName]));

    const rows = await this.prisma.announcement.findMany({
      where: {
        ownerId: { in: ownerIds },
        AND: [
          { OR: [{ propertyId: null }, { propertyId: { in: propertyIds } }] },
          { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        ],
      },
      orderBy: { publishedAt: 'desc' },
      take: 20,
    });

    return rows.map((a) => ({
      announcement_id: a.announcementId,
      title: a.title,
      body: a.body,
      property_id: a.propertyId,
      property_name: a.propertyId ? propertyNameById.get(a.propertyId) ?? null : null,
      published_at: a.publishedAt,
    }));
  }

  async listNotifications(authUserId: string) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const rows = await this.prisma.tenantInAppNotification.findMany({
      where: { userId: identityUserId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return rows.map((n) => ({
      notification_id: n.notificationId,
      title: n.title,
      body: n.body,
      payload: n.payload,
      read_at: n.readAt,
      created_at: n.createdAt,
    }));
  }

  async markNotificationRead(authUserId: string, notificationId: string) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const updated = await this.prisma.tenantInAppNotification.updateMany({
      where: { notificationId, userId: identityUserId },
      data: { readAt: new Date() },
    });
    if (!updated.count) throw new NotFoundException('Notification not found');
    return { ok: true };
  }

  async createPaymentQr(authUserId: string, paymentId: string) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const paymentRow = await this.prisma.payment.findFirst({
      where: {
        paymentId,
        stay: { userId: identityUserId },
      },
      include: { stay: { include: { property: true, user: true } } },
    });
    if (!paymentRow) throw new NotFoundException('Payment not found');
    const pending = pendingPaymentAmount(paymentRow);
    if (pending <= 0) throw new BadRequestException('Nothing due on this payment');

    const amountPaise = Math.round(pending * 100);
    const qr = await this.payment.createUpiQr({
      amountPaise,
      description: `${paymentTypeLabel(paymentRow.paymentType)} — ${paymentRow.stay.property.propertyName}`,
      notes: {
        paymentId,
        stayId: paymentRow.stayId,
        userId: identityUserId,
      },
    });

    await this.prisma.payment.update({
      where: { paymentId },
      data: { reference: qr.qrCodeId },
    });

    return {
      payment_id: paymentId,
      amount_inr: pending,
      qr_code_id: qr.qrCodeId,
      image_url: qr.imageUrl,
      mock: qr.mock,
      payment_mode: this.payment.mode(),
    };
  }

  /** Razorpay Checkout (order) — preferred over UPI QR on mobile. */
  async startPaymentCheckout(authUserId: string, paymentId: string) {
    const { identityUserId, auth } = await this.resolveContext(authUserId);
    const paymentRow = await this.prisma.payment.findFirst({
      where: {
        paymentId,
        stay: { userId: identityUserId },
      },
      include: {
        stay: {
          include: {
            property: true,
            user: { select: { fullName: true, phone: true, email: true } },
          },
        },
      },
    });
    if (!paymentRow) throw new NotFoundException('Payment not found');
    const pending = pendingPaymentAmount(paymentRow);
    if (pending <= 0) throw new BadRequestException('Nothing due on this payment');

    if (this.payment.mode() === 'razorpay') {
      this.payment.assertRazorpayReady();
    }

    const amountPaise = Math.round(pending * 100);
    const { orderId } = await this.payment.createOrder(paymentId, amountPaise, {
      paymentId,
      stayId: paymentRow.stayId,
      userId: identityUserId,
      type: 'tenant_payment',
    });

    await this.prisma.payment.update({
      where: { paymentId },
      data: { reference: orderId },
    });

    const contact = (paymentRow.stay.user.phone || auth.phone || '')
      .replace(/\D/g, '')
      .slice(-10);
    const description = `${paymentTypeLabel(paymentRow.paymentType)} — ${paymentRow.stay.property.propertyName}`;

    return {
      payment_id: paymentId,
      order_id: orderId,
      amount_paise: amountPaise,
      amount_inr: pending,
      currency: 'INR',
      payment_mode: this.payment.mode(),
      razorpay_key_id: this.payment.razorpayKeyId(),
      description,
      prefill: {
        name: paymentRow.stay.user.fullName,
        email: paymentRow.stay.user.email ?? auth.email ?? undefined,
        contact: contact || undefined,
      },
    };
  }

  async verifyPaymentCheckout(
    authUserId: string,
    paymentId: string,
    body: { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string },
  ) {
    const { identityUserId } = await this.resolveContext(authUserId);
    if (this.payment.mode() !== 'razorpay') {
      throw new BadRequestException('Razorpay verification is not active');
    }

    const paymentRow = await this.prisma.payment.findFirst({
      where: { paymentId, stay: { userId: identityUserId } },
    });
    if (!paymentRow) throw new NotFoundException('Payment not found');

    if (paymentRow.status === 'PAID' && pendingPaymentAmount(paymentRow) <= 0) {
      return { payment_id: paymentId, status: 'PAID', already_paid: true };
    }

    if (
      paymentRow.reference &&
      paymentRow.reference !== body.razorpayOrderId &&
      !paymentRow.reference.startsWith('pay_')
    ) {
      throw new BadRequestException('Order does not match this payment');
    }

    if (
      !this.payment.verifyCheckoutSignature(
        body.razorpayOrderId,
        body.razorpayPaymentId,
        body.razorpaySignature,
      )
    ) {
      throw new BadRequestException('Payment verification failed');
    }

    const total = Number(paymentRow.amount);
    const pending = pendingPaymentAmount(paymentRow);
    const newPaid = Math.min(total, effectivePaidAmount(paymentRow) + pending);

    await this.prisma.payment.update({
      where: { paymentId },
      data: {
        paidAmount: newPaid,
        status: resolvePaymentStatus(total, newPaid),
        paidAt: new Date(),
        reference: body.razorpayPaymentId,
      },
    });
    await this.notifyPaymentReceived(identityUserId, paymentId, pending);

    return {
      payment_id: paymentId,
      status: resolvePaymentStatus(total, newPaid),
      razorpay_payment_id: body.razorpayPaymentId,
    };
  }

  async getPaymentStatus(authUserId: string, paymentId: string) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const paymentRow = await this.prisma.payment.findFirst({
      where: { paymentId, stay: { userId: identityUserId } },
    });
    if (!paymentRow) throw new NotFoundException('Payment not found');
    if (!paymentRow.reference) {
      return {
        payment_id: paymentId,
        status: paymentRow.status,
        pending_amount: pendingPaymentAmount(paymentRow),
        paid: false,
      };
    }

    // Checkout orders / captured payments are confirmed via /verify, not QR poll.
    if (
      paymentRow.reference.startsWith('order_') ||
      paymentRow.reference.startsWith('mock_') ||
      paymentRow.reference.startsWith('pay_')
    ) {
      return {
        payment_id: paymentId,
        status: paymentRow.status,
        pending_amount: pendingPaymentAmount(paymentRow),
        paid: paymentRow.status === 'PAID',
      };
    }

    const qr = await this.payment.fetchUpiQr(paymentRow.reference);
    const received = qr.payments_amount_received / 100;
    const paid = qr.mock ? false : received >= pendingPaymentAmount(paymentRow) - 0.01;

    if (paid && paymentRow.status !== 'PAID') {
      const total = Number(paymentRow.amount);
      const newPaid = Math.min(total, effectivePaidAmount(paymentRow) + received);
      await this.prisma.payment.update({
        where: { paymentId },
        data: {
          paidAmount: newPaid,
          status: resolvePaymentStatus(total, newPaid),
          paidAt: new Date(),
        },
      });
      await this.notifyPaymentReceived(identityUserId, paymentRow.paymentId, newPaid);
    }

    const refreshed = await this.prisma.payment.findUnique({ where: { paymentId } });
    return {
      payment_id: paymentId,
      status: refreshed?.status ?? paymentRow.status,
      pending_amount: refreshed ? pendingPaymentAmount(refreshed) : pendingPaymentAmount(paymentRow),
      paid: refreshed?.status === 'PAID',
      qr_status: qr.status,
    };
  }

  async confirmMockPayment(authUserId: string, paymentId: string) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const paymentRow = await this.prisma.payment.findFirst({
      where: { paymentId, stay: { userId: identityUserId } },
    });
    if (!paymentRow) throw new NotFoundException('Payment not found');

    const isMockQr = (paymentRow.reference ?? '').startsWith('mock_qr_');
    const isMockOrder = (paymentRow.reference ?? '').startsWith('mock_');
    if (this.payment.mode() !== 'mock' && !isMockQr && !isMockOrder) {
      throw new BadRequestException('Mock payment confirmation is only available for mock QR payments');
    }
    if (this.payment.mode() === 'mock') {
      this.payment.assertMockAllowed();
    }

    const total = Number(paymentRow.amount);
    await this.prisma.payment.update({
      where: { paymentId },
      data: { paidAmount: total, status: 'PAID', paidAt: new Date() },
    });
    await this.notifyPaymentReceived(identityUserId, paymentId, total);
    return { payment_id: paymentId, status: 'PAID' };
  }

  async patchProfile(
    authUserId: string,
    body: { emergencyName?: string; emergencyPhone?: string; email?: string },
  ) {
    const { identityUserId } = await this.resolveContext(authUserId);
    return this.identity.updateTenant(identityUserId, body);
  }

  private async notifyPaymentReceived(userId: string, paymentId: string, amount: number) {
    await this.prisma.tenantInAppNotification.create({
      data: {
        userId,
        title: 'Payment received',
        body: `₹${amount.toLocaleString('en-IN')} payment was recorded successfully.`,
        payload: { paymentId, amount },
      },
    });
  }

  async requestCheckout(authUserId: string) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const stay = await this.getActiveStay(identityUserId);
    if (!stay) throw new BadRequestException('You do not have an active stay');
    if (stay.status === 'CHECKOUT_PENDING') {
      throw new BadRequestException('Check-out has already been requested');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.activeStayStatus.update({
        where: { userId: identityUserId },
        data: { checkoutStage: 'REQUESTED' },
      });
      await tx.stay.update({
        where: { stayId: stay.stayId },
        data: {
          status: 'CHECKOUT_PENDING',
          checkoutStage: 'REQUESTED',
          checkoutRequestedAt: new Date(),
        },
      });
    });

    await this.notifications.dispatch({
      ownerId: stay.property.ownerId,
      trigger: 'CHECKOUT',
      title: 'Tenant requested check-out',
      body: `A tenant requested check-out from ${stay.property.propertyName}, room ${stay.room.roomNumber}.`,
      userId: identityUserId,
      stayId: stay.stayId,
    });

    await this.prisma.tenantInAppNotification.create({
      data: {
        userId: identityUserId,
        title: 'Check-out requested',
        body: `Your check-out request for ${stay.property.propertyName} was sent to the PG owner.`,
        payload: { type: 'checkout_requested', stayId: stay.stayId, propertyId: stay.propertyId },
      },
    });

    return {
      stay_id: stay.stayId,
      status: 'CHECKOUT_PENDING',
      property_name: stay.property.propertyName,
      room_number: stay.room.roomNumber,
    };
  }

  async listMaintenance(authUserId: string) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const rows = await this.prisma.maintenanceRequest.findMany({
      where: { stay: { userId: identityUserId } },
      include: { property: { select: { propertyName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return rows.map((r) => ({
      request_id: r.requestId,
      title: r.title,
      description: r.description,
      status: r.status,
      property_name: r.property.propertyName,
      scheduled_at: r.scheduledAt,
      completed_at: r.completedAt,
      created_at: r.createdAt,
    }));
  }

  async createMaintenance(authUserId: string, dto: TenantCreateMaintenanceDto) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const stay = await this.getActiveStay(identityUserId);
    if (!stay) throw new BadRequestException('You need an active stay to request maintenance');

    const request = await this.prisma.maintenanceRequest.create({
      data: {
        ownerId: stay.property.ownerId,
        propertyId: stay.propertyId,
        roomId: stay.roomId,
        stayId: stay.stayId,
        title: dto.title.trim(),
        description: dto.description.trim(),
        status: 'OPEN',
      },
    });

    await this.notifications.dispatch({
      ownerId: stay.property.ownerId,
      trigger: 'CUSTOM',
      title: 'Maintenance request',
      body: `${dto.title.trim()} — room ${stay.room.roomNumber}, ${stay.property.propertyName}.`,
      userId: identityUserId,
      stayId: stay.stayId,
    });

    return { request_id: request.requestId, status: request.status };
  }

  async listSupportCases(authUserId: string) {
    const { identityUserId } = await this.resolveContext(authUserId);
    const rows = await this.prisma.platformSupportCase.findMany({
      where: { userId: identityUserId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return rows.map((c) => ({
      case_id: c.caseId,
      category: c.category,
      title: c.title,
      description: c.description,
      status: c.status,
      admin_notes: c.adminNotes,
      created_at: c.createdAt,
      updated_at: c.updatedAt,
    }));
  }

  async createSupportCase(authUserId: string, dto: TenantCreateSupportCaseDto) {
    const { identityUserId } = await this.resolveContext(authUserId);
    let ownerId: string | undefined;
    let propertyId = dto.propertyId;
    let stayId = dto.stayId;

    if (stayId) {
      const stay = await this.prisma.stay.findFirst({
        where: { stayId, userId: identityUserId },
        include: { property: { select: { ownerId: true, propertyId: true } } },
      });
      if (!stay) throw new NotFoundException('Stay not found');
      ownerId = stay.property.ownerId;
      propertyId = stay.propertyId;
    } else if (propertyId) {
      const stay = await this.prisma.stay.findFirst({
        where: { userId: identityUserId, propertyId },
        include: { property: { select: { ownerId: true } } },
        orderBy: { checkinAt: 'desc' },
      });
      ownerId = stay?.property.ownerId;
      stayId = stay?.stayId;
    } else {
      const active = await this.getActiveStay(identityUserId);
      if (active) {
        ownerId = active.property.ownerId;
        propertyId = active.propertyId;
        stayId = active.stayId;
      }
    }

    const created = await this.prisma.platformSupportCase.create({
      data: {
        userId: identityUserId,
        ownerId,
        propertyId,
        stayId,
        category: dto.category,
        title: dto.title.trim(),
        description: dto.description.trim(),
      },
    });

    return {
      case_id: created.caseId,
      status: created.status,
      category: created.category,
    };
  }

  async getPaymentReceipt(authUserId: string, paymentId: string) {
    const { identityUserId, auth } = await this.resolveContext(authUserId);
    const paymentRow = await this.prisma.payment.findFirst({
      where: { paymentId, stay: { userId: identityUserId } },
      include: {
        stay: {
          include: {
            property: { select: { propertyName: true, address: true, city: true } },
            room: { select: { roomNumber: true } },
            user: { select: { fullName: true, phone: true } },
          },
        },
      },
    });
    if (!paymentRow) throw new NotFoundException('Payment not found');

    const paid = effectivePaidAmount(paymentRow);
    return {
      receipt_id: paymentRow.paymentId,
      receipt_number: `SID-${paymentRow.paymentId.slice(0, 8).toUpperCase()}`,
      tenant_name: paymentRow.stay.user.fullName,
      tenant_phone: paymentRow.stay.user.phone,
      property_name: paymentRow.stay.property.propertyName,
      property_address: paymentRow.stay.property.address,
      property_city: paymentRow.stay.property.city,
      room_number: paymentRow.stay.room.roomNumber,
      payment_type: paymentTypeLabel(paymentRow.paymentType),
      total_amount: Number(paymentRow.amount),
      paid_amount: paid,
      status: paymentRow.status,
      paid_at: paymentRow.paidAt,
      due_at: paymentRow.dueAt,
      reference: paymentRow.reference,
      issued_at: new Date().toISOString(),
      issued_to_phone: auth.phone,
    };
  }
}
