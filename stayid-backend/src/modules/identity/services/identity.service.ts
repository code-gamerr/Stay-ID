import {
  ConflictException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AadhaarCrypto } from '../../../shared/crypto/aadhaar.crypto';
import { RabbitMqService, QUEUES } from '../../../queue/queue';
import { IdentityRepository } from '../repositories/identity.repository';
import { RegisterTenantDto } from '../dto/register-tenant.dto';
import { UpdateTenantDto } from '../dto/update-tenant.dto';
import { UploadDocumentDto } from '../dto/upload-document.dto';

const MAX_DOC_BYTES = 5 * 1024 * 1024;

@Injectable()
export class IdentityService {
  constructor(
    private readonly repo: IdentityRepository,
    private readonly aadhaar: AadhaarCrypto,
    private readonly mq: RabbitMqService,
  ) {}

  async searchByAadhaar(aadhaar: string) {
    const hash = this.aadhaar.hash(aadhaar);
    const tenant = await this.repo.findSummaryByAadhaarHash(hash);
    return { found: Boolean(tenant), tenant: tenant ? this.toSummary(tenant) : null };
  }

  async register(dto: RegisterTenantDto, actorAuthUserId?: string) {
    const hash = this.aadhaar.hash(dto.aadhaar);
    if (await this.repo.findSummaryByAadhaarHash(hash)) {
      throw new ConflictException('Tenant already exists for this Aadhaar');
    }
    const user = await this.repo.createTenant({
      aadhaarHash: hash,
      aadhaarEncrypted: this.aadhaar.encrypt(dto.aadhaar),
      fullName: dto.fullName,
      phone: dto.phone,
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
    return this.toSummary(created);
  }

  async getSummary(userId: string) {
    const tenant = await this.repo.findSummaryById(userId);
    if (!tenant) throw new NotFoundException('Tenant not found');
    return this.toSummary(tenant);
  }

  async uploadDocument(userId: string, dto: UploadDocumentDto, actorAuthUserId?: string) {
    const tenant = await this.repo.findSummaryById(userId);
    if (!tenant) throw new NotFoundException('Tenant not found');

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

    await this.repo.writeAudit({
      actorAuthUserId,
      action: 'identity.document_uploaded',
      resourceType: 'identity.documents',
      resourceId: doc.documentId,
      afterState: { userId, documentType: dto.documentType, storageUrl },
    });

    return {
      document_id: doc.documentId,
      document_type: doc.documentType,
      storage_url: doc.storageUrl,
      mime_type: doc.mimeType,
    };
  }

  async updateTenant(userId: string, dto: UpdateTenantDto, actorAuthUserId?: string) {
    const existing = await this.repo.findSummaryById(userId);
    if (!existing) throw new NotFoundException('Tenant not found');

    const updated = await this.repo.updateTenant(userId, {
      ...(dto.aadhaar
        ? {
            aadhaarHash: this.aadhaar.hash(dto.aadhaar),
            aadhaarEncrypted: this.aadhaar.encrypt(dto.aadhaar),
          }
        : {}),
      fullName: dto.fullName,
      phone: dto.phone,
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
    return this.toSummary(updated);
  }

  private toSummary(
    u: NonNullable<Awaited<ReturnType<IdentityRepository['findSummaryById']>>>,
  ) {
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
