import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class IdentityRepository {
  constructor(private readonly prisma: PrismaService) {}

  findSummaryByAadhaarHash(aadhaarHash: string) {
    return this.prisma.user.findUnique({
      where: { aadhaarHash },
      include: { reputation: true, activeStayStatus: true, verification: true },
    });
  }

  findSummaryById(userId: string) {
    return this.prisma.user.findUnique({
      where: { userId },
      include: { reputation: true, activeStayStatus: true, verification: true },
    });
  }

  findAccommodationHistoryByUserId(userId: string) {
    return this.prisma.stay.findMany({
      where: { userId },
      include: {
        property: {
          select: {
            propertyId: true,
            propertyName: true,
            propertyType: true,
            city: true,
            state: true,
            address: true,
            ownerId: true,
          },
        },
        room: { select: { roomNumber: true } },
        ownerFeedback: {
          select: {
            rating: true,
            comments: true,
            tags: true,
            createdAt: true,
          },
        },
      },
      orderBy: { checkinAt: 'desc' },
    });
  }

  createTenant(data: Prisma.UserCreateInput) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({ data });
      await tx.userReputation.create({ data: { userId: user.userId } });
      await tx.verification.create({ data: { userId: user.userId } });
      await tx.activeStayStatus.create({ data: { userId: user.userId } });
      return user;
    });
  }

  async updateTenant(userId: string, data: Prisma.UserUpdateInput) {
    return this.prisma.user.update({
      where: { userId },
      data,
      include: { reputation: true, activeStayStatus: true, verification: true },
    });
  }

  writeAudit(entry: Prisma.AuditLogCreateInput) {
    return this.prisma.auditLog.create({ data: entry });
  }

  createDocument(data: Prisma.DocumentCreateInput) {
    return this.prisma.document.create({ data });
  }

  findVerificationQueue() {
    return this.prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        verification: {
          OR: [
            { aadhaarVerified: false },
            { phoneVerified: false },
            { emailVerified: false },
            { documentVerified: false },
          ],
        },
      },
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
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  updateVerification(userId: string, data: Prisma.VerificationUpdateInput) {
    return this.prisma.verification.update({
      where: { userId },
      data,
      include: { user: { select: { userId: true, fullName: true } } },
    });
  }
}
