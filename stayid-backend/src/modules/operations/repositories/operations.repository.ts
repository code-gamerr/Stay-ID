import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class OperationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  listCategories() {
    return this.prisma.complaintCategory.findMany({
      where: { isActive: true },
      orderBy: { label: 'asc' },
    });
  }

  listComplaints(ownerId: string, propertyId?: string) {
    return this.prisma.complaint.findMany({
      where: { ownerId, ...(propertyId ? { propertyId } : {}) },
      include: {
        category: true,
        property: { select: { propertyName: true } },
        stay: { include: { room: { select: { roomNumber: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  countOpenComplaints(ownerId: string) {
    return this.prisma.complaint.count({
      where: {
        ownerId,
        status: { in: ['OPEN', 'ASSIGNED', 'IN_PROGRESS'] },
      },
    });
  }

  createComplaint(data: {
    ownerId: string;
    propertyId: string;
    categoryId: string;
    title: string;
    description: string;
    roomId?: string;
    stayId?: string;
    userId?: string;
    priority?: string;
  }) {
    return this.prisma.complaint.create({
      data: {
        ownerId: data.ownerId,
        propertyId: data.propertyId,
        categoryId: data.categoryId,
        title: data.title,
        description: data.description,
        roomId: data.roomId,
        stayId: data.stayId,
        userId: data.userId,
        priority: data.priority ?? 'MEDIUM',
      },
      include: { category: true },
    });
  }

  findComplaintForOwner(complaintId: string, ownerId: string) {
    return this.prisma.complaint.findFirst({
      where: { complaintId, ownerId },
      include: { category: true },
    });
  }

  findComplaintWithDetails(complaintId: string, ownerId: string) {
    return this.prisma.complaint.findFirst({
      where: { complaintId, ownerId },
      include: {
        category: true,
        property: { select: { propertyName: true } },
        stay: { include: { room: { select: { roomNumber: true } } } },
      },
    });
  }

  updateComplaintStatus(complaintId: string, status: string, message?: string, actorId?: string) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.complaint.findUnique({ where: { complaintId } });
      const updated = await tx.complaint.update({
        where: { complaintId },
        data: {
          status: status as never,
          ...(status === 'RESOLVED' || status === 'CLOSED' ? { resolvedAt: new Date() } : {}),
        },
        include: { category: true },
      });
      if (message) {
        await tx.complaintUpdate.create({
          data: {
            complaintId,
            actorId,
            message,
            statusFrom: before?.status,
            statusTo: status,
          },
        });
      }
      return updated;
    });
  }

  listMaintenance(ownerId: string, propertyId?: string) {
    return this.prisma.maintenanceRequest.findMany({
      where: { ownerId, ...(propertyId ? { propertyId } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  createMaintenance(data: {
    ownerId: string;
    propertyId: string;
    title: string;
    description: string;
    roomId?: string;
    stayId?: string;
  }) {
    return this.prisma.maintenanceRequest.create({ data });
  }
}
