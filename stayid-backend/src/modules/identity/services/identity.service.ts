import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AadhaarCrypto } from '../../../shared/crypto/aadhaar.crypto';
import { normalizePhoneForStorage } from '../../../shared/phone/normalize';
import { MediaAccessService } from '../../../shared/media/media-access.service';
import { MediaAccessScope } from '../../../shared/media/media-token.service';
import { RabbitMqService, QUEUES } from '../../../queue/queue';
import { PrismaService } from '../../../database/prisma.service';
import { propertyTypeLabel } from '../../property/property-type-label';
import {
  effectivePaidAmount,
  pendingPaymentAmount,
} from '../../stay/payment-amounts';
import { paymentTypeLabel } from '../../stay/payment-type-label';
import { nextRentDueDate } from '../../../shared/rent-due-date';
import { IdentityRepository } from '../repositories/identity.repository';
import { RegisterTenantDto } from '../dto/register-tenant.dto';
import { UpdateTenantDto } from '../dto/update-tenant.dto';
import { UploadDocumentDto } from '../dto/upload-document.dto';
import { PatchTenantVerificationDto } from '../dto/patch-tenant-verification.dto';

const MAX_DOC_BYTES = 5 * 1024 * 1024;

type IdentityMediaViewer = { ownerId?: string; isAdmin?: boolean };

@Injectable()
export class IdentityService {
  constructor(
    private readonly repo: IdentityRepository,
    private readonly prisma: PrismaService,
    private readonly aadhaar: AadhaarCrypto,
    private readonly mq: RabbitMqService,
    private readonly media: MediaAccessService,
  ) {}

  private mediaScope(tenantUserId: string, viewer?: IdentityMediaViewer): MediaAccessScope {
    if (viewer?.isAdmin || !viewer?.ownerId) return { kind: 'admin' };
    return { kind: 'owner', ownerId: viewer.ownerId, tenantUserId };
  }

  private signStorageUrl(
    storageUrl: string | null | undefined,
    scope: MediaAccessScope,
  ): string | null {
    return this.media.issueClientUrl(storageUrl, scope);
  }

  async searchByAadhaar(aadhaar: string, viewer?: IdentityMediaViewer) {
    const hash = this.aadhaar.hash(aadhaar);
    const tenant = await this.repo.findSummaryByAadhaarHash(hash);
    return { found: Boolean(tenant), tenant: tenant ? this.toSummary(tenant, viewer) : null };
  }

  async register(dto: RegisterTenantDto, actorAuthUserId?: string, viewer?: IdentityMediaViewer) {
    const hash = this.aadhaar.hash(dto.aadhaar);
    if (await this.repo.findSummaryByAadhaarHash(hash)) {
      throw new ConflictException('Tenant already exists for this Aadhaar');
    }
    const user = await this.repo.createTenant({
      aadhaarHash: hash,
      aadhaarEncrypted: this.aadhaar.encrypt(dto.aadhaar),
      fullName: dto.fullName,
      phone: normalizePhoneForStorage(dto.phone),
      email: dto.email,
      dob: dto.dob ? new Date(dto.dob) : undefined,
      gender: dto.gender,
      fatherName: dto.fatherName,
      occupation: dto.occupation,
      addressLine1: dto.addressLine1,
      addressLine2: dto.addressLine2,
      city: dto.city,
      state: dto.state,
      pincode: dto.pincode,
      emergencyName: dto.emergencyName,
      emergencyPhone: dto.emergencyPhone,
    });
    await this.repo.writeAudit({
      actorAuthUserId,
      action: 'identity.tenant_registered',
      resourceType: 'identity.users',
      resourceId: user.userId,
      afterState: { userId: user.userId, fullName: user.fullName },
    });
    await this.mq.publish(QUEUES.REPUTATION, { type: 'recalculate-user', userId: user.userId });
    const created = await this.repo.findSummaryById(user.userId);
    if (!created) throw new NotFoundException('Tenant not found after registration');
    return this.toSummary(created, viewer);
  }

  async getSummary(userId: string, viewerOwnerId?: string, isAdmin?: boolean) {
    if (viewerOwnerId) {
      await this.assertTenantPortfolioAccess(userId, viewerOwnerId);
    }
    const tenant = await this.repo.findSummaryById(userId);
    if (!tenant) throw new NotFoundException('Tenant not found');
    const summary = this.toSummary(tenant, { ownerId: viewerOwnerId, isAdmin });
    const current = await this.resolveCurrentAccommodation(tenant.activeStayStatus);
    return { ...summary, current_accommodation: current };
  }

  private async assertTenantPortfolioAccess(userId: string, ownerId: string) {
    const link = await this.prisma.stay.findFirst({
      where: { userId, property: { ownerId } },
      select: { stayId: true },
    });
    if (!link) {
      throw new ForbiddenException('This tenant is not linked to your properties');
    }
  }

  async getTenantPaymentSummary(userId: string, viewerOwnerId?: string) {
    const tenant = await this.repo.findSummaryById(userId);
    if (!tenant) throw new NotFoundException('Tenant not found');

    const stayFilter = {
      userId,
      ...(viewerOwnerId ? { property: { ownerId: viewerOwnerId } } : {}),
    };

    const activeStay = await this.prisma.stay.findFirst({
      where: {
        ...stayFilter,
        status: { in: ['ACTIVE', 'CHECKOUT_PENDING', 'RESERVED'] },
      },
      orderBy: { checkinAt: 'desc' },
      include: {
        property: { select: { propertyName: true, ownerId: true } },
        room: { select: { roomNumber: true, monthlyRent: true } },
        payments: {
          where: { status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] } },
          orderBy: { dueAt: 'asc' },
        },
      },
    });

    const payments = await this.prisma.payment.findMany({
      where: { stay: stayFilter },
      include: {
        stay: {
          select: {
            property: { select: { propertyName: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });

    const now = new Date();
    const pendingRentDue = (activeStay?.payments ?? []).find(
      (p) => p.paymentType === 'RENT' && p.dueAt,
    )?.dueAt;
    const nextDue =
      pendingRentDue ??
      (activeStay ? nextRentDueDate(activeStay.checkinAt, now, { includeToday: true }) : null);
    const monthlyRent =
      activeStay && Number(activeStay.room.monthlyRent) > 0
        ? Number(activeStay.room.monthlyRent)
        : 0;

    const currentPendingItems = (activeStay?.payments ?? []).map((p) => ({
      payment_id: p.paymentId,
      reason: paymentTypeLabel(p.paymentType),
      payment_type: p.paymentType,
      pending_amount: pendingPaymentAmount(p),
      due_at: p.dueAt,
    }));

    const totalPendingOnStay = currentPendingItems.reduce((s, i) => s + i.pending_amount, 0);

    const historyRows = payments.map((p) => {
        const paid = effectivePaidAmount(p);
        const pending = pendingPaymentAmount(p);
        return {
          payment_id: p.paymentId,
          stay_id: p.stayId,
          reason: paymentTypeLabel(p.paymentType),
          payment_type: p.paymentType,
          property_name: p.stay.property.propertyName,
          total_amount: Number(p.amount),
          paid_amount: paid,
          pending_amount: pending,
          status: p.status,
          paid_at: p.paidAt,
          reference: p.reference,
          due_at: p.dueAt,
          recorded_at: p.createdAt,
        };
      });

    const totalPaidAllTime = historyRows.reduce((s, p) => s + p.paid_amount, 0);
    const totalPendingAllTime = historyRows.reduce((s, p) => s + p.pending_amount, 0);

    return {
      user_id: userId,
      full_name: tenant.fullName,
      has_active_stay: Boolean(activeStay),
      active_stay: activeStay
        ? {
            stay_id: activeStay.stayId,
            property_name: activeStay.property.propertyName,
            room_number: activeStay.room.roomNumber,
            status: activeStay.status,
          }
        : null,
      next_month:
        activeStay && monthlyRent > 0 && nextDue
          ? {
              amount: monthlyRent,
              monthly_rent: monthlyRent,
              due_date: nextDue.toISOString().slice(0, 10),
              period_label: nextDue.toLocaleDateString('en-IN', {
                month: 'long',
                year: 'numeric',
              }),
            }
          : null,
      current_balance: {
        total_pending: totalPendingOnStay,
        items: currentPendingItems,
      },
      totals: {
        total_paid: totalPaidAllTime,
        total_pending: totalPendingAllTime,
        payment_count: historyRows.length,
      },
      payment_history: historyRows,
    };
  }

  async getAccommodationHistory(userId: string, viewerOwnerId?: string) {
    const tenant = await this.repo.findSummaryById(userId);
    if (!tenant) throw new NotFoundException('Tenant not found');

    const stays = await this.repo.findAccommodationHistoryByUserId(userId);
    return {
      user_id: userId,
      full_name: tenant.fullName,
      total_stays: stays.length,
      history: stays.map((s) => ({
        stay_id: s.stayId,
        property_id: s.propertyId,
        property_name: s.property.propertyName,
        property_type: s.property.propertyType,
        property_type_label: propertyTypeLabel(s.property.propertyType),
        city: s.property.city,
        state: s.property.state,
        address: s.property.address,
        room_number: s.room.roomNumber,
        status: s.status,
        checkin_at: s.checkinAt,
        checkout_completed_at: s.checkoutCompletedAt,
        is_your_property: viewerOwnerId ? s.property.ownerId === viewerOwnerId : false,
        owner_feedback: s.ownerFeedback
          ? {
              rating: s.ownerFeedback.rating,
              comments: s.ownerFeedback.comments,
              tags: s.ownerFeedback.tags,
              created_at: s.ownerFeedback.createdAt,
            }
          : null,
        feedback_required:
          Boolean(viewerOwnerId) &&
          s.property.ownerId === viewerOwnerId &&
          s.status === 'COMPLETED' &&
          !s.ownerFeedback,
      })),
    };
  }

  private async resolveCurrentAccommodation(
    active: NonNullable<
      Awaited<ReturnType<IdentityRepository['findSummaryById']>>
    >['activeStayStatus'],
  ) {
    if (!active?.activeStay || !active.currentPropertyId) return null;

    const property = await this.prisma.property.findUnique({
      where: { propertyId: active.currentPropertyId },
      select: {
        propertyId: true,
        propertyName: true,
        propertyType: true,
        city: true,
        state: true,
        address: true,
      },
    });
    if (!property) return null;

    const room = active.currentRoomId
      ? await this.prisma.room.findUnique({
          where: { roomId: active.currentRoomId },
          select: { roomNumber: true },
        })
      : null;

    return {
      property_id: property.propertyId,
      property_name: property.propertyName,
      property_type: property.propertyType,
      property_type_label: propertyTypeLabel(property.propertyType),
      city: property.city,
      state: property.state,
      address: property.address,
      room_number: room?.roomNumber ?? null,
      checkin_at: active.checkinDate,
      checkout_stage: active.checkoutStage,
    };
  }

  async uploadDocument(
    userId: string,
    dto: UploadDocumentDto,
    actorAuthUserId?: string,
    viewerOwnerId?: string,
    isAdmin?: boolean,
  ) {
    const tenant = await this.repo.findSummaryById(userId);
    if (!tenant) throw new NotFoundException('Tenant not found');

    if (viewerOwnerId) {
      await this.assertTenantPortfolioAccess(userId, viewerOwnerId);
    } else if (!isAdmin) {
      throw new ForbiddenException('Not allowed to upload documents for this tenant');
    }

    const buffer = Buffer.from(dto.dataBase64, 'base64');
    if (!buffer.length) throw new ConflictException('Empty file');
    if (buffer.length > MAX_DOC_BYTES) {
      throw new PayloadTooLargeException('File must be under 5 MB');
    }

    const safeName = dto.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const dir = join(process.cwd(), 'uploads', 'tenants', userId);
    await mkdir(dir, { recursive: true });
    const storedName = `${dto.documentType.toLowerCase()}-${Date.now()}-${safeName}`;
    const absolutePath = join(dir, storedName);
    await writeFile(absolutePath, buffer);

    const storageUrl = `/uploads/tenants/${userId}/${storedName}`;
    const doc = await this.repo.createDocument({
      user: { connect: { userId } },
      documentType: dto.documentType,
      storageUrl,
      mimeType: dto.mimeType,
    });

    if (dto.documentType === 'PROFILE_PHOTO') {
      await this.repo.updateTenant(userId, { profilePhotoUrl: storageUrl });
    }

    await this.repo.writeAudit({
      actorAuthUserId,
      action: 'identity.document_uploaded',
      resourceType: 'identity.documents',
      resourceId: doc.documentId,
      afterState: { userId, documentType: dto.documentType, storageUrl },
    });

    const scope = this.mediaScope(userId, { ownerId: viewerOwnerId, isAdmin });

    return {
      document_id: doc.documentId,
      document_type: doc.documentType,
      storage_url: this.signStorageUrl(doc.storageUrl, scope),
      mime_type: doc.mimeType,
    };
  }

  async updateTenant(
    userId: string,
    dto: UpdateTenantDto,
    actorAuthUserId?: string,
    viewerOwnerId?: string,
  ) {
    const existing = await this.repo.findSummaryById(userId);
    if (!existing) throw new NotFoundException('Tenant not found');

    if (viewerOwnerId) {
      await this.assertTenantPortfolioAccess(userId, viewerOwnerId);
    }

    if (dto.aadhaar && actorAuthUserId) {
      const subOwner = await this.prisma.subOwner.findUnique({
        where: { authUserId: actorAuthUserId },
      });
      if (subOwner?.isActive) {
        throw new ForbiddenException('Sub-owners cannot update Aadhaar details');
      }
    }

    const updated = await this.repo.updateTenant(userId, {
      ...(dto.aadhaar
        ? {
            aadhaarHash: this.aadhaar.hash(dto.aadhaar),
            aadhaarEncrypted: this.aadhaar.encrypt(dto.aadhaar),
          }
        : {}),
      fullName: dto.fullName,
      ...(dto.phone ? { phone: normalizePhoneForStorage(dto.phone) } : {}),
      email: dto.email,
      dob: dto.dob ? new Date(dto.dob) : undefined,
      gender: dto.gender,
      fatherName: dto.fatherName,
      occupation: dto.occupation,
      addressLine1: dto.addressLine1,
      addressLine2: dto.addressLine2,
      city: dto.city,
      state: dto.state,
      pincode: dto.pincode,
      emergencyName: dto.emergencyName,
      emergencyPhone: dto.emergencyPhone,
    });

    await this.repo.writeAudit({
      actorAuthUserId,
      action: 'identity.tenant_updated',
      resourceType: 'identity.users',
      resourceId: userId,
      beforeState: { fullName: existing.fullName, phone: existing.phone, email: existing.email },
      afterState: { fullName: updated.fullName, phone: updated.phone, email: updated.email },
    });
    return this.toSummary(updated, { ownerId: viewerOwnerId, isAdmin: !viewerOwnerId });
  }

  async listVerificationQueue() {
    const rows = await this.repo.findVerificationQueue();
    return rows.map((u) => this.toVerificationQueueItem(u));
  }

  async patchTenantVerification(
    userId: string,
    dto: PatchTenantVerificationDto,
    actorAuthUserId?: string,
  ) {
    const existing = await this.repo.findSummaryById(userId);
    if (!existing?.verification) throw new NotFoundException('Tenant not found');

    const hasPatch =
      dto.aadhaarVerified !== undefined ||
      dto.phoneVerified !== undefined ||
      dto.emailVerified !== undefined ||
      dto.documentVerified !== undefined;
    if (!hasPatch) {
      throw new BadRequestException('At least one verification field is required');
    }

    const v = existing.verification;
    const next = {
      aadhaarVerified: dto.aadhaarVerified ?? v.aadhaarVerified,
      phoneVerified: dto.phoneVerified ?? v.phoneVerified,
      emailVerified: dto.emailVerified ?? v.emailVerified,
      documentVerified: dto.documentVerified ?? v.documentVerified,
    };
    const fullyVerified =
      next.aadhaarVerified &&
      next.phoneVerified &&
      next.emailVerified &&
      next.documentVerified;

    await this.repo.updateVerification(userId, {
      aadhaarVerified: next.aadhaarVerified,
      phoneVerified: next.phoneVerified,
      emailVerified: next.emailVerified,
      documentVerified: next.documentVerified,
      verifiedAt: fullyVerified ? new Date() : null,
      verifiedBy: fullyVerified ? actorAuthUserId ?? null : null,
    });

    await this.repo.writeAudit({
      actorAuthUserId,
      action: 'identity.verification_updated',
      resourceType: 'identity.verification',
      resourceId: userId,
      beforeState: {
        aadhaarVerified: v.aadhaarVerified,
        phoneVerified: v.phoneVerified,
        emailVerified: v.emailVerified,
        documentVerified: v.documentVerified,
      },
      afterState: next,
    });

    await this.mq.publish(QUEUES.REPUTATION, { type: 'recalculate-user', userId });

    const refreshed = await this.repo.findSummaryById(userId);
    if (!refreshed) throw new NotFoundException('Tenant not found');
    const withDocs = await this.prisma.user.findUnique({
      where: { userId },
      include: {
        verification: true,
        documents: {
          select: {
            documentId: true,
            documentType: true,
            storageUrl: true,
            mimeType: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!withDocs) throw new NotFoundException('Tenant not found');
    return this.toVerificationQueueItem(withDocs);
  }

  private toVerificationQueueItem(
    u: Awaited<ReturnType<IdentityRepository['findVerificationQueue']>>[number],
  ) {
    const v = u.verification!;
    const pending: ('aadhaar' | 'phone' | 'email' | 'documents')[] = [];
    if (!v.aadhaarVerified) pending.push('aadhaar');
    if (!v.phoneVerified) pending.push('phone');
    if (!v.emailVerified) pending.push('email');
    if (!v.documentVerified) pending.push('documents');

    const dobIso = u.dob ? u.dob.toISOString().slice(0, 10) : null;

    const adminScope: MediaAccessScope = { kind: 'admin' };

    return {
      user_id: u.userId,
      full_name: u.fullName,
      phone: u.phone,
      email: u.email,
      profile_photo_url: this.signStorageUrl(u.profilePhotoUrl, adminScope),
      created_at: u.createdAt,
      application: {
        father_name: u.fatherName,
        dob: dobIso,
        age: dobIso ? this.ageFromDob(dobIso) : null,
        gender: u.gender,
        occupation: u.occupation,
        aadhaar: this.aadhaar.decryptForDisplay(u.aadhaarEncrypted),
        address_line_1: u.addressLine1,
        address_line_2: u.addressLine2,
        city: u.city,
        state: u.state,
        pincode: u.pincode,
        emergency_name: u.emergencyName,
        emergency_phone: u.emergencyPhone,
      },
      verification: {
        aadhaar_verified: v.aadhaarVerified,
        phone_verified: v.phoneVerified,
        email_verified: v.emailVerified,
        document_verified: v.documentVerified,
        verified_at: v.verifiedAt,
      },
      pending_items: pending,
      documents: u.documents.map((d) => ({
        document_id: d.documentId,
        document_type: d.documentType,
        storage_url: this.signStorageUrl(d.storageUrl, adminScope),
        mime_type: d.mimeType,
        created_at: d.createdAt,
      })),
    };
  }

  private ageFromDob(dobIso: string): number | null {
    const birth = new Date(`${dobIso}T00:00:00Z`);
    if (Number.isNaN(birth.getTime())) return null;
    const today = new Date();
    let age = today.getUTCFullYear() - birth.getUTCFullYear();
    const m = today.getUTCMonth() - birth.getUTCMonth();
    if (m < 0 || (m === 0 && today.getUTCDate() < birth.getUTCDate())) age -= 1;
    return age >= 0 && age <= 150 ? age : null;
  }

  private toSummary(
    u: NonNullable<Awaited<ReturnType<IdentityRepository['findSummaryById']>>>,
    viewer?: IdentityMediaViewer,
  ) {
    const scope = this.mediaScope(u.userId, viewer);
    return {
      user_id: u.userId,
      full_name: u.fullName,
      phone: u.phone,
      email: u.email,
      dob: u.dob,
      gender: u.gender,
      father_name: u.fatherName,
      occupation: u.occupation,
      address_line_1: u.addressLine1,
      address_line_2: u.addressLine2,
      city: u.city,
      state: u.state,
      pincode: u.pincode,
      emergency_name: u.emergencyName,
      emergency_phone: u.emergencyPhone,
      profile_photo_url: this.signStorageUrl(u.profilePhotoUrl, scope),
      fraud_risk_level: u.fraudRiskLevel,
      fraud_report_count: u.fraudReportCount,
      trust_score: u.reputation ? Number(u.reputation.trustScore) : 50,
      active_stay: u.activeStayStatus?.activeStay ?? false,
      current_stay_id: u.activeStayStatus?.currentStayId,
      current_property_id: u.activeStayStatus?.currentPropertyId,
      current_room_id: u.activeStayStatus?.currentRoomId,
      checkin_date: u.activeStayStatus?.checkinDate,
      checkout_stage: u.activeStayStatus?.checkoutStage,
      verification: u.verification
        ? {
            aadhaar_verified: u.verification.aadhaarVerified,
            phone_verified: u.verification.phoneVerified,
            email_verified: u.verification.emailVerified,
            document_verified: u.verification.documentVerified,
          }
        : null,
      created_at: u.createdAt,
    };
  }
}
