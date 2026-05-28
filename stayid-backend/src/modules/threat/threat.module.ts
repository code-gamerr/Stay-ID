import { Module } from '@nestjs/common';
import { ThreatController } from './controllers/threat.controller';
import { ThreatRepository } from './repositories/threat.repository';
import { FraudReportService } from './services/fraud-report.service';
import { InvestigationService } from './services/investigation.service';

@Module({
  controllers: [ThreatController],
  providers: [ThreatRepository, FraudReportService, InvestigationService],
})
export class ThreatModule {}
