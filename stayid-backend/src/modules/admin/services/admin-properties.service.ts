import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { UpdateAdminPropertyDto } from '../dto/update-admin-property.dto';

@Injectable()
export class AdminPropertiesService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const rows = await this.prisma.property.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { ownerId: true, fullName: true, businessName: true, email: true } },
        _count: { select: { rooms: true, stays: true } },
      },
      take: 500,
    });
    return rows.map((p) => ({
      property_id: p.propertyId,
      property_name: p.propertyName,
      property_type: p.propertyType,
      city: p.city,
      state: p.state,
      is_active: p.isActive,
      approval_status: p.approvalStatus,
      owner_id: p.owner.ownerId,
      owner_name: p.owner.fullName,
      owner_business: p.owner.businessName,
      owner_email: p.owner.email,
      room_count: p._count.rooms,
      stay_count: p._count.stays,
      created_at: p.createdAt,
    }));
  }

  async update(propertyId: string, dto: UpdateAdminPropertyDto) {
    const existing = await this.prisma.property.findUnique({ where: { propertyId } });
    if (!existing) throw new NotFoundException('Property not found');
    const updated = await this.prisma.property.update({
      where: { propertyId },
      data: {
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.approvalStatus !== undefined ? { approvalStatus: dto.approvalStatus } : {}),
      },
      include: {
        owner: { select: { ownerId: true, fullName: true, businessName: true, email: true } },
        _count: { select: { rooms: true, stays: true } },
      },
    });
    return {
      property_id: updated.propertyId,
      property_name: updated.propertyName,
      property_type: updated.propertyType,
      city: updated.city,
      state: updated.state,
      is_active: updated.isActive,
      approval_status: updated.approvalStatus,
      owner_id: updated.owner.ownerId,
      owner_name: updated.owner.fullName,
      owner_business: updated.owner.businessName,
      owner_email: updated.owner.email,
      room_count: updated._count.rooms,
      stay_count: updated._count.stays,
      created_at: updated.createdAt,
    };
  }
}
