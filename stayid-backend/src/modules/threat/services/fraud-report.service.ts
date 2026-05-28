import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { CreateFraudReportDto } from '../dto/create-fraud-report.dto';
import { ThreatRepository } from '../repositories/threat.repository';

@Injectable()
export class FraudReportService {
  constructor(
    private readonly repo: ThreatRepository,
    private readonly prisma: PrismaService,
  ) {}

  async create(dto: CreateFraudReportDto, actorAuthUserId?: string) {
    const report = await this.repo.createReport({
      user: { connect: { userId: dto.reportedUserId } },
      category: dto.category,
      description: dto.description,
      propertyId: dto.propertyId,
      stayId: dto.stayId,
      reportedByAuthUserId: actorAuthUserId,
    });
    await this.prisma.user.update({
      where: { userId: dto.reportedUserId },
      data: {
        fraudReportCount: { increment: 1 },
        latestFraudReportAt: new Date(),
      },
    });
    return report;
  }

  summary(userId: string) {
    return this.repo.fraudSummary(userId);
  }

  list() {
    return this.repo.listReports().then((rows) =>
      rows.map((r) => ({
        fraud_report_id: r.fraudReportId,
        reported_user_id: r.reportedUserId,
        tenant_name: r.user.fullName,
        category: r.category,
        description: r.description,
        risk_level: r.riskLevel,
        status: r.status,
        property_id: r.propertyId,
        stay_id: r.stayId,
        created_at: r.createdAt,
      })),
    );
  }
}
