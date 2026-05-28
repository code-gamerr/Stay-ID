import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { AuthUser, isAdmin } from '../../shared/types/auth-user';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('owner')
  @Permissions('property:manage')
  owner(@Query('propertyId') propertyId: string | undefined, @CurrentUser() user: AuthUser) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    return this.dashboard.ownerSummary(propertyId, ownerId);
  }

  @Get('owner/reports')
  @Permissions('property:manage')
  ownerReports(
    @Query('propertyId') propertyId: string | undefined,
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    return this.dashboard.ownerReports({ propertyId, ownerId, from, to });
  }

  @Get('admin')
  @Permissions('admin:owners')
  admin() {
    return this.dashboard.adminSummary();
  }
}
