import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';
import { PropertyService } from '../../property/services/property.service';
import { CheckinDto } from '../dto/checkin.dto';
import { ActivateCheckinDto, CreateCheckinPaymentQrDto } from '../dto/checkin-payment.dto';
import { CompleteCheckoutDto, SubmitOwnerFeedbackDto } from '../dto/complete-checkout.dto';
import { CheckinService } from '../services/checkin.service';
import { CheckoutService } from '../services/checkout.service';
import { CheckoutSettlementService } from '../services/checkout-settlement.service';
import { StayQueryService } from '../services/stay-query.service';
import { TransferStayService } from '../services/transfer-stay.service';
import { TransferStayDto } from '../dto/transfer-stay.dto';

@Controller('stays')
export class StayController {
  constructor(
    private readonly checkin: CheckinService,
    private readonly checkout: CheckoutService,
    private readonly settlement: CheckoutSettlementService,
    private readonly query: StayQueryService,
    private readonly properties: PropertyService,
    private readonly transfer: TransferStayService,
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

  @Get('checkin/payment-config')
  @Permissions('stay:checkin')
  checkinPaymentConfig() {
    return this.checkin.getPaymentConfig();
  }

  @Post('checkin/payment-qr')
  @Permissions('stay:checkin')
  async createCheckinPaymentQr(
    @Body() dto: CreateCheckinPaymentQrDto,
    @CurrentUser() user: AuthUser,
  ) {
    await this.properties.assertPropertyAccess(dto.propertyId, user);
    return this.checkin.createCheckinPaymentQr(dto, user.sub);
  }

  @Get(':stayId/checkin/payment-status')
  @Permissions('stay:checkin')
  checkinPaymentStatus(@Param('stayId') stayId: string, @CurrentUser() user: AuthUser) {
    return this.query.assertStayAccess(stayId, user).then(() =>
      this.checkin.getCheckinPaymentStatus(stayId),
    );
  }

  @Post(':stayId/checkin/activate')
  @Permissions('stay:checkin')
  activateCheckin(
    @Param('stayId') stayId: string,
    @Body() dto: ActivateCheckinDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.query.assertStayAccess(stayId, user).then(() =>
      this.checkin.activateCheckin(stayId, dto, user.sub),
    );
  }

  @Post(':stayId/checkin/cancel')
  @Permissions('stay:checkin')
  cancelCheckinPayment(@Param('stayId') stayId: string, @CurrentUser() user: AuthUser) {
    return this.query.assertStayAccess(stayId, user).then(() =>
      this.checkin.cancelCheckinPayment(stayId, user.sub),
    );
  }

  @Post('checkin')
  @Permissions('stay:checkin')
  async doCheckin(@Body() dto: CheckinDto, @CurrentUser() user: AuthUser) {
    await this.properties.assertPropertyAccess(dto.propertyId, user);
    return this.checkin.checkin(dto, user.sub);
  }

  @Get(':stayId/checkout/settlement')
  @Permissions('stay:checkout')
  checkoutSettlement(
    @Param('stayId') stayId: string,
    @Query('checkout_at') checkoutAt: string,
    @Query('deposit_deductions') depositDeductions: string | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    if (!checkoutAt?.trim()) {
      throw new BadRequestException('checkout_at query parameter is required');
    }
    const deductions =
      depositDeductions != null && depositDeductions !== ''
        ? Number(depositDeductions)
        : undefined;
    return this.query.assertStayAccess(stayId, user).then(() =>
      this.settlement.getSettlement(
        stayId,
        checkoutAt,
        user,
        deductions != null && !Number.isNaN(deductions) ? deductions : undefined,
      ),
    );
  }

  @Get(':stayId')
  @Permissions('stay:checkin')
  detail(@Param('stayId') stayId: string, @CurrentUser() user: AuthUser) {
    return this.query.detail(stayId, user);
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
  completeCheckout(
    @Param('stayId') stayId: string,
    @Body() dto: CompleteCheckoutDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.query.assertStayAccess(stayId, user).then(() =>
      this.checkout.completeCheckout(stayId, dto, user.ownerId ?? undefined, user.sub),
    );
  }

  @Get(':stayId/transfer/preview')
  @Permissions('stay:checkin')
  transferPreview(
    @Param('stayId') stayId: string,
    @Query('roomId') roomId: string,
    @CurrentUser() user: AuthUser,
  ) {
    if (!user.ownerId) throw new ForbiddenException('Owner account required');
    if (!roomId) throw new BadRequestException('roomId query parameter is required');
    return this.query.assertStayAccess(stayId, user).then(() =>
      this.transfer.previewBilling(stayId, roomId, user.ownerId!),
    );
  }

  @Post(':stayId/transfer')
  @Permissions('stay:checkin')
  transferStay(
    @Param('stayId') stayId: string,
    @Body() dto: TransferStayDto,
    @CurrentUser() user: AuthUser,
  ) {
    if (!user.ownerId) throw new ForbiddenException('Owner account required');
    return this.query.assertStayAccess(stayId, user).then(() =>
      this.transfer.transfer(stayId, dto, user.ownerId!, user.sub),
    );
  }

  @Post(':stayId/owner-feedback')
  @Permissions('stay:checkout')
  submitOwnerFeedback(
    @Param('stayId') stayId: string,
    @Body() dto: SubmitOwnerFeedbackDto,
    @CurrentUser() user: AuthUser,
  ) {
    if (!user.ownerId) {
      throw new ForbiddenException('Owner account required');
    }
    return this.query.assertStayAccess(stayId, user).then(() =>
      this.checkout.submitOwnerFeedback(stayId, dto, user.ownerId!, user.sub),
    );
  }
}
