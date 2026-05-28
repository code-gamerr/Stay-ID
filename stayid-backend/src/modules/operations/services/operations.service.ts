import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';
import { PropertyService } from '../../property/services/property.service';
import { AuditService } from '../../../shared/audit/audit.service';
import { OperationsRepository } from '../repositories/operations.repository';
import { CreateComplaintDto, CreateMaintenanceDto, UpdateComplaintStatusDto } from '../dto/operations.dto';

@Injectable()
export class OperationsService {
  constructor(
    private readonly repo: OperationsRepository,
    private readonly properties: PropertyService,
    private readonly audit: AuditService,
  ) {}

  private ownerId(user: AuthUser) {
    if (isAdmin(user)) throw new BadRequestException('Owner context required');
    if (!user.ownerId) throw new ForbiddenException('Owner account required');
    return user.ownerId;
  }

  categories() {
    return this.repo.listCategories();
  }

  async listComplaints(user: AuthUser, propertyId?: string) {
    const ownerId = this.ownerId(user);
    if (propertyId) await this.properties.assertPropertyAccess(propertyId, user);
    return this.repo.listComplaints(ownerId, propertyId);
  }

  async createComplaint(dto: CreateComplaintDto, user: AuthUser) {
    const ownerId = this.ownerId(user);
    await this.properties.assertPropertyAccess(dto.propertyId, user);
    const complaint = await this.repo.createComplaint({ ...dto, ownerId });
    await this.audit.log({
      actorAuthUserId: user.sub,
      action: 'complaint.create',
      resourceType: 'complaint',
      resourceId: complaint.complaintId,
    });
    return complaint;
  }

  async updateComplaintStatus(complaintId: string, dto: UpdateComplaintStatusDto, user: AuthUser) {
    const ownerId = this.ownerId(user);
    const complaints = await this.repo.listComplaints(ownerId);
    if (!complaints.some((c) => c.complaintId === complaintId)) {
      throw new ForbiddenException('Complaint not accessible');
    }
    const updated = await this.repo.updateComplaintStatus(
      complaintId,
      dto.status,
      dto.message,
      user.sub,
    );
    await this.audit.log({
      actorAuthUserId: user.sub,
      action: 'complaint.status',
      resourceType: 'complaint',
      resourceId: complaintId,
      afterState: { status: dto.status },
    });
    return updated;
  }

  async listMaintenance(user: AuthUser, propertyId?: string) {
    const ownerId = this.ownerId(user);
    if (propertyId) await this.properties.assertPropertyAccess(propertyId, user);
    return this.repo.listMaintenance(ownerId, propertyId);
  }

  async createMaintenance(dto: CreateMaintenanceDto, user: AuthUser) {
    const ownerId = this.ownerId(user);
    await this.properties.assertPropertyAccess(dto.propertyId, user);
    const req = await this.repo.createMaintenance({ ...dto, ownerId });
    await this.audit.log({
      actorAuthUserId: user.sub,
      action: 'maintenance.create',
      resourceType: 'maintenance_request',
      resourceId: req.requestId,
    });
    return req;
  }
}
