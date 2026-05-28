import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AuthUser } from '../../../shared/types/auth-user';
import { AutomationService } from '../services/automation.service';

@Controller('automation')
export class AutomationController {
  constructor(private readonly automation: AutomationService) {}

  @Get('rules')
  @Permissions('property:manage')
  listRules(@CurrentUser() user: AuthUser) {
    return this.automation.listRules(user);
  }

  @Post('rules')
  @Permissions('property:manage')
  createRule(@Body() body: Record<string, unknown>, @CurrentUser() user: AuthUser) {
    return this.automation.createRule(body, user);
  }

  @Patch('rules/:ruleId')
  @Permissions('property:manage')
  updateRule(
    @Param('ruleId') ruleId: string,
    @Body() body: Record<string, unknown>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.automation.updateRule(ruleId, body, user);
  }

  @Get('scheduled')
  @Permissions('property:manage')
  scheduled(@CurrentUser() user: AuthUser) {
    return this.automation.listScheduled(user);
  }

  @Get('logs')
  @Permissions('property:manage')
  logs(@CurrentUser() user: AuthUser) {
    return this.automation.listLogs(user);
  }
}
