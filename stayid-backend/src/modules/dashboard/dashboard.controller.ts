import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { AuthUser, isAdmin } from '../../shared/types/auth-user';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('owner')
  @Permissions('identity:read')
  owner(@Query('propertyId') propertyId: string | undefined, @CurrentUser() user: AuthUser) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    return this.dashboard.ownerSummary(propertyId, ownerId);
  }

  @Get('owner/reports')
  @Permissions('identity:read')
  ownerReports(
    @Query('propertyId') propertyId: string | undefined,
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    return this.dashboard.ownerReports({ propertyId, ownerId, from, to });
  }

  @Get('owner/payment-summary')
  @Permissions('property:manage')
  ownerPaymentSummary(
    @Query('propertyId') propertyId: string | undefined,
    @Query('balance') balance: string | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    const balanceFilter =
      balance === 'with_due' || balance === 'paid_up' ? balance : 'all';
    return this.dashboard.paymentSummary({ ownerId, propertyId, balance: balanceFilter });
  }

  @Get('admin/payment-summary')
  @Permissions('admin:owners')
  adminPaymentSummary(
    @Query('ownerId') ownerId: string | undefined,
    @Query('propertyId') propertyId: string | undefined,
    @Query('balance') balance: string | undefined,
  ) {
    const balanceFilter =
      balance === 'with_due' || balance === 'paid_up' ? balance : 'all';
    return this.dashboard.paymentSummary({
      ownerId,
      propertyId,
      balance: balanceFilter,
      adminScope: true,
    });
  }

  @Get('admin')
  @Permissions('admin:owners')
  admin() {
    return this.dashboard.adminSummary();
  }

  @Get('admin/analytics')
  @Permissions('admin:owners')
  adminAnalytics() {
    return this.dashboard.adminAnalytics();
  }

  @Get('admin/risk')
  @Permissions('admin:owners')
  adminRisk() {
    return this.dashboard.adminRiskMonitoring();
  }

  @Get('admin/threat')
  @Permissions('admin:owners')
  adminThreat() {
    return this.dashboard.adminThreatMonitoring();
  }
}
