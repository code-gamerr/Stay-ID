import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateInvestigationDto, UpdateInvestigationDto } from '../dto/investigation.dto';
import { ThreatRepository } from '../repositories/threat.repository';

@Injectable()
export class InvestigationService {
  constructor(private readonly repo: ThreatRepository) {}

  list() {
    return this.repo.listInvestigations();
  }

  async create(dto: CreateInvestigationDto) {
    const report = await this.repo.findReport(dto.fraudReportId);
    if (!report) throw new NotFoundException('Fraud report not found');
    return this.repo.createInvestigation({
      fraudReport: { connect: { fraudReportId: dto.fraudReportId } },
      assignedTo: dto.assignedTo,
    });
  }

  async update(investigationId: string, dto: UpdateInvestigationDto) {
    const existing = await this.repo.findInvestigation(investigationId);
    if (!existing) throw new NotFoundException('Investigation not found');

    const closedAt =
      dto.status === 'CLOSED' && existing.status !== 'CLOSED' ? new Date() : existing.closedAt;

    const updated = await this.repo.updateInvestigation(investigationId, {
      status: dto.status,
      findings: dto.findings,
      assignedTo: dto.assignedTo,
      closedAt,
    });

    if (dto.status === 'CLOSED') {
      await this.repo.updateReportStatus(existing.fraudReportId, 'RESOLVED');
    }

    return updated;
  }
}
