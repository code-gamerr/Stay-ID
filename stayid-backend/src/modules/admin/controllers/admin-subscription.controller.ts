import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AdminSubscriptionService } from '../services/admin-subscription.service';
import { UpdateSubscriptionPlanDto } from '../dto/update-subscription-plan.dto';

@Controller('admin/subscription-plans')
export class AdminSubscriptionController {
  constructor(private readonly plans: AdminSubscriptionService) {}

  @Get()
  @Permissions('admin:owners')
  list() {
    return this.plans.list();
  }

  @Patch(':planKey')
  @Permissions('admin:owners')
  update(@Param('planKey') planKey: string, @Body() dto: UpdateSubscriptionPlanDto) {
    return this.plans.update(planKey, dto);
  }
}
