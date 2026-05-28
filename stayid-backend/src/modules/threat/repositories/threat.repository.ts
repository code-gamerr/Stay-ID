import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class ThreatRepository {
  constructor(private readonly prisma: PrismaService) {}

  createReport(data: Prisma.FraudReportCreateInput) {
    return this.prisma.fraudReport.create({ data });
  }

  fraudSummary(userId: string) {
    return this.prisma.fraudReport.groupBy({
      by: ['status'],
      where: { reportedUserId: userId },
      _count: true,
    });
  }

  listReports(limit = 100) {
    return this.prisma.fraudReport.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { fullName: true, userId: true } } },
    });
  }

  findReport(fraudReportId: string) {
    return this.prisma.fraudReport.findUnique({ where: { fraudReportId } });
  }

  updateReportStatus(fraudReportId: string, status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'REJECTED') {
    return this.prisma.fraudReport.update({
      where: { fraudReportId },
      data: { status },
    });
  }

  createInvestigation(data: Prisma.InvestigationCreateInput) {
    return this.prisma.investigation.create({ data });
  }

  findInvestigation(investigationId: string) {
    return this.prisma.investigation.findUnique({ where: { investigationId } });
  }

  listInvestigations(limit = 100) {
    return this.prisma.investigation.findMany({
      take: limit,
      orderBy: { openedAt: 'desc' },
      include: {
        fraudReport: {
          include: { user: { select: { fullName: true, userId: true } } },
        },
      },
    });
  }

  updateInvestigation(investigationId: string, data: Prisma.InvestigationUpdateInput) {
    return this.prisma.investigation.update({ where: { investigationId }, data });
  }
}
