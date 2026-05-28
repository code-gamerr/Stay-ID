import { Controller, Get } from '@nestjs/common';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { SignupService } from '../services/signup.service';

@Controller('admin/signups')
export class AdminSignupController {
  constructor(private readonly signup: SignupService) {}

  @Get()
  @Permissions('admin:owners')
  listSignups() {
    return this.signup.listSignups();
  }

  @Get('sales-leads')
  @Permissions('admin:owners')
  listSalesLeads() {
    return this.signup.listSalesLeads();
  }
}
