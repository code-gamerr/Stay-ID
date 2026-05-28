import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';
import { PropertyService } from '../../property/services/property.service';
import { CheckinDto } from '../dto/checkin.dto';
import { CheckinService } from '../services/checkin.service';
import { CheckoutService } from '../services/checkout.service';
import { StayQueryService } from '../services/stay-query.service';

@Controller('stays')
export class StayController {
  constructor(
    private readonly checkin: CheckinService,
    private readonly checkout: CheckoutService,
    private readonly query: StayQueryService,
    private readonly properties: PropertyService,
  ) {}

  @Get()
  @Permissions('stay:checkin')
  list(
    @Query('propertyId') propertyId: string | undefined,
    @Query('status') status: string | undefined,
    @Query('userId') userId: string | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    return this.query.list({ propertyId, status, userId, ownerId });
  }

  @Get(':stayId')
  @Permissions('stay:checkin')
  detail(@Param('stayId') stayId: string, @CurrentUser() user: AuthUser) {
    return this.query.detail(stayId, user);
  }

  @Post('checkin')
  @Permissions('stay:checkin')
  async doCheckin(@Body() dto: CheckinDto, @CurrentUser() user: AuthUser) {
    await this.properties.assertPropertyAccess(dto.propertyId, user);
    return this.checkin.checkin(dto, user.sub);
  }

  @Post(':stayId/checkout/request')
  @Permissions('stay:checkout')
  requestCheckout(@Param('stayId') stayId: string, @CurrentUser() user: AuthUser) {
    return this.query.assertStayAccess(stayId, user).then(() =>
      this.checkout.requestCheckout(stayId, user.sub),
    );
  }

  @Post(':stayId/checkout/complete')
  @Permissions('stay:checkout')
  completeCheckout(@Param('stayId') stayId: string, @CurrentUser() user: AuthUser) {
    return this.query.assertStayAccess(stayId, user).then(() =>
      this.checkout.completeCheckout(stayId, user.sub),
    );
  }
}
