import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AdminUpdateSupportCaseDto } from '../dto/admin-support.dto';
import { AdminSupportService } from '../services/admin-support.service';

@Controller('admin/support-cases')
export class AdminSupportController {
  constructor(private readonly support: AdminSupportService) {}

  @Get()
  @Permissions('admin:owners')
  list(@Query('status') status?: string) {
    return this.support.listCases(status);
  }

  @Patch(':caseId')
  @Permissions('admin:owners')
  update(@Param('caseId') caseId: string, @Body() dto: AdminUpdateSupportCaseDto) {
    return this.support.updateCase(caseId, dto);
  }
}
