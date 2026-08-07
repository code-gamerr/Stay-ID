import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { AdminUpdateSupportCaseDto } from '../dto/admin-support.dto';

@Injectable()
export class AdminSupportService {
  constructor(private readonly prisma: PrismaService) {}

  async listCases(status?: string) {
    const rows = await this.prisma.platformSupportCase.findMany({
      where: status ? { status: status as never } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const userIds = [...new Set(rows.map((r) => r.userId))];
    const ownerIds = [...new Set(rows.map((r) => r.ownerId).filter(Boolean))] as string[];
    const propertyIds = [...new Set(rows.map((r) => r.propertyId).filter(Boolean))] as string[];

    const [users, owners, properties] = await Promise.all([
      this.prisma.user.findMany({
        where: { userId: { in: userIds } },
        select: { userId: true, fullName: true, phone: true },
      }),
      ownerIds.length
        ? this.prisma.owner.findMany({
            where: { ownerId: { in: ownerIds } },
            select: { ownerId: true, businessName: true, fullName: true },
          })
        : Promise.resolve([]),
      propertyIds.length
        ? this.prisma.property.findMany({
            where: { propertyId: { in: propertyIds } },
            select: { propertyId: true, propertyName: true, city: true },
          })
        : Promise.resolve([]),
    ]);

    const userById = new Map(users.map((u) => [u.userId, u]));
    const ownerById = new Map(owners.map((o) => [o.ownerId, o]));
    const propertyById = new Map(properties.map((p) => [p.propertyId, p]));

    return rows.map((c) => ({
      case_id: c.caseId,
      category: c.category,
      title: c.title,
      description: c.description,
      status: c.status,
      admin_notes: c.adminNotes,
      tenant_name: userById.get(c.userId)?.fullName ?? null,
      tenant_phone: userById.get(c.userId)?.phone ?? null,
      owner_name:
        (c.ownerId ? ownerById.get(c.ownerId)?.businessName : null) ??
        (c.ownerId ? ownerById.get(c.ownerId)?.fullName : null) ??
        null,
      property_name: c.propertyId ? propertyById.get(c.propertyId)?.propertyName ?? null : null,
      property_city: c.propertyId ? propertyById.get(c.propertyId)?.city ?? null : null,
      stay_id: c.stayId,
      created_at: c.createdAt,
      updated_at: c.updatedAt,
    }));
  }

  async updateCase(caseId: string, dto: AdminUpdateSupportCaseDto) {
    const existing = await this.prisma.platformSupportCase.findUnique({ where: { caseId } });
    if (!existing) throw new NotFoundException('Support case not found');

    const updated = await this.prisma.platformSupportCase.update({
      where: { caseId },
      data: {
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.adminNotes !== undefined ? { adminNotes: dto.adminNotes.trim() || null } : {}),
      },
    });

    if (dto.status === 'RESOLVED' || dto.status === 'CLOSED') {
      await this.prisma.tenantInAppNotification.create({
        data: {
          userId: existing.userId,
          title: 'nexStayIn support update',
          body:
            dto.adminNotes?.trim() ||
            `Your support case "${existing.title}" was marked ${dto.status.toLowerCase().replace('_', ' ')}.`,
          payload: { type: 'support_update', caseId, status: dto.status },
        },
      });
    }

    return {
      case_id: updated.caseId,
      status: updated.status,
      admin_notes: updated.adminNotes,
    };
  }
}
