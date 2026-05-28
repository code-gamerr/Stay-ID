import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { Request } from 'express';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { CreateFraudReportDto } from '../dto/create-fraud-report.dto';
import { CreateInvestigationDto, UpdateInvestigationDto } from '../dto/investigation.dto';
import { FraudReportService } from '../services/fraud-report.service';
import { InvestigationService } from '../services/investigation.service';

@Controller('threat')
export class ThreatController {
  constructor(
    private readonly fraud: FraudReportService,
    private readonly investigations: InvestigationService,
  ) {}

  @Get('fraud-reports')
  @Permissions('threat:investigate')
  listReports() {
    return this.fraud.list();
  }

  @Post('fraud-reports')
  @Permissions('threat:report')
  create(@Body() dto: CreateFraudReportDto, @Req() req: Request) {
    const user = req.user as { sub?: string } | undefined;
    return this.fraud.create(dto, user?.sub);
  }

  @Get('users/:userId/fraud-summary')
  @Permissions('threat:investigate')
  summary(@Param('userId') userId: string) {
    return this.fraud.summary(userId);
  }

  @Get('investigations')
  @Permissions('threat:investigate')
  listInvestigations() {
    return this.investigations.list();
  }

  @Post('investigations')
  @Permissions('threat:investigate')
  createInvestigation(@Body() dto: CreateInvestigationDto) {
    return this.investigations.create(dto);
  }

  @Patch('investigations/:investigationId')
  @Permissions('threat:investigate')
  updateInvestigation(
    @Param('investigationId') investigationId: string,
    @Body() dto: UpdateInvestigationDto,
  ) {
    return this.investigations.update(investigationId, dto);
  }
}
