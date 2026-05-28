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
}
