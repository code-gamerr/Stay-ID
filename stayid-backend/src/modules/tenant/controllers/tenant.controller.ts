import { Body, Controller, Get, Param, Patch, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { Public } from '../../auth/decorators/public.decorator';
import { respondWithAuthTokens, type AuthTokenPayload } from '../../auth/auth-cookies';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { AuthUser } from '../../../shared/types/auth-user';
import {
  TenantInviteAcceptDto,
  TenantOtpRequestDto,
  TenantOtpVerifyDto,
  TenantPinLoginDto,
  TenantSetPinDto,
  TenantCheckinAccessDto,
  TenantDeviceVerificationCompleteDto,
} from '../dto/tenant-auth.dto';
import { TenantCreateComplaintDto } from '../dto/tenant-complaint.dto';
import { TenantComplaintFeedbackDto } from '../dto/tenant-complaint-feedback.dto';
import { TenantCheckoutFeedbackDto } from '../dto/tenant-checkout-feedback.dto';
import {
  TenantCreateMaintenanceDto,
  TenantCreateSupportCaseDto,
} from '../dto/tenant-operations.dto';
import { VerifyTenantPaymentDto } from '../dto/tenant-payment.dto';
import { TenantAuthService } from '../services/tenant-auth.service';
import { TenantService } from '../services/tenant.service';

type TenantAuthResult =
  | AuthTokenPayload
  | {
      requiresDeviceVerification: boolean;
      verificationId: string;
      expiresAt: Date;
      message: string;
    };

function respondTenantAuth(res: Response, result: TenantAuthResult, req: Request) {
  if ('requiresDeviceVerification' in result) {
    return result;
  }
  return respondWithAuthTokens(res, result, req);
}

@Controller('auth/tenant')
export class TenantAuthController {
  constructor(private readonly tenantAuth: TenantAuthService) {}

  @Public()
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  @Post('otp/request')
  requestOtp(@Body() dto: TenantOtpRequestDto) {
    return this.tenantAuth.requestOtp(dto);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('otp/verify')
  async verifyOtp(
    @Body() dto: TenantOtpVerifyDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.tenantAuth.verifyOtp(dto, {
      userAgent: req.get('user-agent'),
      ip: req.ip,
    });
    return respondTenantAuth(res, tokens, req);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('pin-login')
  async pinLogin(
    @Body() dto: TenantPinLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.tenantAuth.loginWithPin(dto, {
      userAgent: req.get('user-agent'),
      ip: req.ip,
    });
    return respondTenantAuth(res, tokens, req);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('device-verification/complete-login')
  async completeDeviceLogin(
    @Body() body: TenantDeviceVerificationCompleteDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.tenantAuth.completeDeviceVerificationLogin(body, body.verificationId, {
      userAgent: req.get('user-agent'),
      ip: req.ip,
    });
    return respondWithAuthTokens(res, tokens, req);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('invite/accept')
  async acceptInvite(
    @Body() dto: TenantInviteAcceptDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.tenantAuth.acceptInvite(dto, {
      userAgent: req.get('user-agent'),
      ip: req.ip,
    });
    return respondWithAuthTokens(res, tokens, req);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('checkin-access')
  async checkinAccess(
    @Body() dto: TenantCheckinAccessDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.tenantAuth.exchangeCheckinAccessToken(dto.token, {
      userAgent: req.get('user-agent'),
      ip: req.ip,
    });
    return respondWithAuthTokens(res, tokens, req);
  }

  @Post('pin')
  @Permissions('tenant:write')
  setPin(@Req() req: Request, @Body() dto: TenantSetPinDto) {
    const user = req.user as { sub: string };
    return this.tenantAuth.setPinForAuthUser(user.sub, dto.pin, dto.confirmPin);
  }
}

@Controller('tenant')
export class TenantController {
  constructor(
    private readonly tenant: TenantService,
    private readonly tenantAuth: TenantAuthService,
  ) {}

  @Get('me')
  @Permissions('tenant:read')
  me(@Req() req: Request) {
    const user = req.user as { sub: string };
    return this.tenant.getMe(user.sub);
  }

  @Get('accommodation-history')
  @Permissions('tenant:read')
  accommodationHistory(@Req() req: Request) {
    const user = req.user as { sub: string };
    return this.tenant.getAccommodationHistory(user.sub);
  }

  @Get('payments')
  @Permissions('tenant:pay')
  payments(@Req() req: Request) {
    const user = req.user as { sub: string };
    return this.tenant.getPayments(user.sub);
  }

  @Post('payments/:paymentId/pay-qr')
  @Permissions('tenant:pay')
  payQr(@Req() req: Request, @Param('paymentId') paymentId: string) {
    const user = req.user as { sub: string };
    return this.tenant.createPaymentQr(user.sub, paymentId);
  }

  @Post('payments/:paymentId/checkout')
  @Permissions('tenant:pay')
  paymentCheckout(@Req() req: Request, @Param('paymentId') paymentId: string) {
    const user = req.user as { sub: string };
    return this.tenant.startPaymentCheckout(user.sub, paymentId);
  }

  @Post('payments/:paymentId/verify')
  @Permissions('tenant:pay')
  verifyPayment(
    @Req() req: Request,
    @Param('paymentId') paymentId: string,
    @Body() dto: VerifyTenantPaymentDto,
  ) {
    const user = req.user as { sub: string };
    return this.tenant.verifyPaymentCheckout(user.sub, paymentId, dto);
  }

  @Get('payments/:paymentId/status')
  @Permissions('tenant:pay')
  paymentStatus(@Req() req: Request, @Param('paymentId') paymentId: string) {
    const user = req.user as { sub: string };
    return this.tenant.getPaymentStatus(user.sub, paymentId);
  }

  @Post('payments/:paymentId/mock-confirm')
  @Permissions('tenant:pay')
  mockConfirm(@Req() req: Request, @Param('paymentId') paymentId: string) {
    const user = req.user as { sub: string };
    return this.tenant.confirmMockPayment(user.sub, paymentId);
  }

  @Get('complaints/categories')
  @Permissions('tenant:complaint')
  complaintCategories() {
    return this.tenant.listComplaintCategories();
  }

  @Get('complaints')
  @Permissions('tenant:complaint')
  complaints(@Req() req: Request) {
    const user = req.user as { sub: string };
    return this.tenant.listComplaints(user.sub);
  }

  @Get('complaints/:complaintId')
  @Permissions('tenant:complaint')
  complaint(@Req() req: Request, @Param('complaintId') complaintId: string) {
    const user = req.user as { sub: string };
    return this.tenant.getComplaint(user.sub, complaintId);
  }

  @Post('complaints')
  @Permissions('tenant:complaint')
  createComplaint(@Req() req: Request, @Body() dto: TenantCreateComplaintDto) {
    const user = req.user as { sub: string };
    return this.tenant.createComplaint(user.sub, dto);
  }

  @Post('complaints/:complaintId/feedback')
  @Permissions('tenant:complaint')
  submitComplaintFeedback(
    @Req() req: Request,
    @Param('complaintId') complaintId: string,
    @Body() dto: TenantComplaintFeedbackDto,
  ) {
    const user = req.user as { sub: string };
    return this.tenant.submitComplaintFeedback(user.sub, complaintId, dto);
  }

  @Get('checkout-feedback/pending')
  @Permissions('tenant:read')
  pendingCheckoutFeedback(@Req() req: Request) {
    const user = req.user as { sub: string };
    return this.tenant.listPendingCheckoutFeedback(user.sub);
  }

  @Post('stays/:stayId/checkout-feedback')
  @Permissions('tenant:read')
  submitCheckoutFeedback(
    @Req() req: Request,
    @Param('stayId') stayId: string,
    @Body() dto: TenantCheckoutFeedbackDto,
  ) {
    const user = req.user as { sub: string };
    return this.tenant.submitCheckoutFeedback(user.sub, stayId, dto);
  }

  @Get('announcements')
  @Permissions('tenant:read')
  announcements(@Req() req: Request) {
    const user = req.user as { sub: string };
    return this.tenant.listAnnouncements(user.sub);
  }

  @Get('notifications')
  @Permissions('tenant:read')
  notifications(@Req() req: Request) {
    const user = req.user as { sub: string };
    return this.tenant.listNotifications(user.sub);
  }

  @Patch('notifications/:notificationId/read')
  @Permissions('tenant:read')
  markRead(@Req() req: Request, @Param('notificationId') notificationId: string) {
    const user = req.user as { sub: string };
    return this.tenant.markNotificationRead(user.sub, notificationId);
  }

  @Patch('profile')
  @Permissions('tenant:write')
  patchProfile(
    @Req() req: Request,
    @Body() body: { emergencyName?: string; emergencyPhone?: string; email?: string },
  ) {
    const user = req.user as { sub: string };
    return this.tenant.patchProfile(user.sub, body);
  }

  @Post('invites/:identityUserId')
  @Permissions('identity:write')
  createInvite(@Param('identityUserId') identityUserId: string, @CurrentUser() user: AuthUser) {
    return this.tenantAuth.createOwnerAppInvite(identityUserId, user.sub);
  }

  @Post('checkout-request')
  @Permissions('tenant:read')
  requestCheckout(@Req() req: Request) {
    const user = req.user as { sub: string };
    return this.tenant.requestCheckout(user.sub);
  }

  @Get('maintenance')
  @Permissions('tenant:read')
  maintenanceList(@Req() req: Request) {
    const user = req.user as { sub: string };
    return this.tenant.listMaintenance(user.sub);
  }

  @Post('maintenance')
  @Permissions('tenant:read')
  createMaintenance(@Req() req: Request, @Body() dto: TenantCreateMaintenanceDto) {
    const user = req.user as { sub: string };
    return this.tenant.createMaintenance(user.sub, dto);
  }

  @Get('support-cases')
  @Permissions('tenant:read')
  supportCases(@Req() req: Request) {
    const user = req.user as { sub: string };
    return this.tenant.listSupportCases(user.sub);
  }

  @Post('support-cases')
  @Permissions('tenant:read')
  createSupportCase(@Req() req: Request, @Body() dto: TenantCreateSupportCaseDto) {
    const user = req.user as { sub: string };
    return this.tenant.createSupportCase(user.sub, dto);
  }

  @Get('payments/:paymentId/receipt')
  @Permissions('tenant:pay')
  paymentReceipt(@Req() req: Request, @Param('paymentId') paymentId: string) {
    const user = req.user as { sub: string };
    return this.tenant.getPaymentReceipt(user.sub, paymentId);
  }
}
