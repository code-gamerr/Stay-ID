import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';
import { PrismaService } from '../../../database/prisma.service';
import { PropertyService } from '../../property/services/property.service';
import { AuditService } from '../../../shared/audit/audit.service';
import { OperationsRepository } from '../repositories/operations.repository';
import { CreateComplaintDto, CreateMaintenanceDto, UpdateComplaintStatusDto } from '../dto/operations.dto';
import { NotificationDispatchService } from '../../../shared/notifications/notification-dispatch.service';

@Injectable()
export class OperationsService {
  constructor(
    private readonly repo: OperationsRepository,
    private readonly properties: PropertyService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationDispatchService,
    private readonly prisma: PrismaService,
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
    const rows = await this.repo.listComplaints(ownerId, propertyId);
    const userIds = [...new Set(rows.map((r) => r.userId).filter(Boolean))] as string[];
    const tenants =
      userIds.length > 0
        ? await this.prisma.user.findMany({
            where: { userId: { in: userIds } },
            select: { userId: true, fullName: true, phone: true },
          })
        : [];
    const tenantById = new Map(tenants.map((t) => [t.userId, t]));
    return rows.map((c) => this.mapComplaint(c, c.userId ? tenantById.get(c.userId) : null));
  }

  async countOpenComplaints(user: AuthUser) {
    const ownerId = this.ownerId(user);
    const count = await this.repo.countOpenComplaints(ownerId);
    return { count };
  }

  private mapComplaint(
    c: Awaited<ReturnType<OperationsRepository['listComplaints']>>[number],
    tenant?: { fullName: string; phone: string } | null,
  ) {
    return {
      complaint_id: c.complaintId,
      title: c.title,
      description: c.description,
      status: c.status,
      priority: c.priority,
      category: c.category.label,
      category_id: c.categoryId,
      property_id: c.propertyId,
      property_name: c.property.propertyName,
      room_number: c.stay?.room?.roomNumber ?? null,
      tenant_name: tenant?.fullName ?? null,
      tenant_phone: tenant?.phone ?? null,
      user_id: c.userId,
      created_at: c.createdAt,
    };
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
    const complaint = await this.repo.findComplaintForOwner(complaintId, ownerId);
    if (!complaint) throw new ForbiddenException('Complaint not accessible');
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
    await this.notifications.dispatch({
      ownerId,
      trigger: 'COMPLAINT_UPDATE',
      title: 'Complaint status updated',
      body: `"${updated.title}" is now ${dto.status.replace(/_/g, ' ').toLowerCase()}.`,
      payload: { complaintId, status: dto.status },
    });
    if (complaint.userId) {
      const reply = dto.message?.trim();
      const statusLabel = dto.status.replace(/_/g, ' ').toLowerCase();
      const isResolved = dto.status === 'RESOLVED' || dto.status === 'CLOSED';

      if (isResolved) {
        await this.prisma.tenantInAppNotification.create({
          data: {
            userId: complaint.userId,
            title: `Resolved: "${updated.title}"`,
            body: reply
              ? `${reply}\n\nPlease rate how your PG handled this issue.`
              : `Your complaint "${updated.title}" has been marked ${statusLabel}. Please share feedback on how it was handled.`,
            payload: {
              type: 'complaint_resolved',
              complaintId,
              status: dto.status,
              feedbackRequired: true,
              ...(reply ? { reply } : {}),
            },
          },
        });
      } else if (reply) {
        await this.prisma.tenantInAppNotification.create({
          data: {
            userId: complaint.userId,
            title: `Reply on "${updated.title}"`,
            body: reply,
            payload: {
              type: 'complaint_reply',
              complaintId,
              status: dto.status,
              reply,
            },
          },
        });
      } else {
        await this.prisma.tenantInAppNotification.create({
          data: {
            userId: complaint.userId,
            title: 'Complaint update',
            body: `"${updated.title}" is now ${statusLabel}.`,
            payload: {
              type: 'complaint_update',
              complaintId,
              status: dto.status,
            },
          },
        });
      }
    }
    const refreshed = await this.repo.findComplaintWithDetails(complaintId, ownerId);
    if (!refreshed) return { complaint_id: complaintId, status: dto.status };
    const tenant = complaint.userId
      ? await this.prisma.user.findUnique({
          where: { userId: complaint.userId },
          select: { fullName: true, phone: true },
        })
      : null;
    return this.mapComplaint(refreshed, tenant);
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
