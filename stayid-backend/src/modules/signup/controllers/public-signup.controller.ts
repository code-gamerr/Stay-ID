import { Body, Controller, Get, Headers, Param, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { Public } from '../../auth/decorators/public.decorator';
import { ContactSalesDto } from '../dto/contact-sales.dto';
import { CreateSignupDto } from '../dto/create-signup.dto';
import { MockPaymentDto, VerifyPaymentDto } from '../dto/verify-payment.dto';
import { SignupService } from '../services/signup.service';
import { PlatformPreviewService } from '../services/platform-preview.service';

@Controller('public')
@Public()
export class PublicSignupController {
  constructor(
    private readonly signup: SignupService,
    private readonly platformPreview: PlatformPreviewService,
  ) {}

  @Get('signup/config')
  config() {
    return this.signup.getPublicConfig();
  }

  @Get('platform-preview')
  getPlatformPreview() {
    return this.platformPreview.getPreview();
  }

  @Post('sales/contact')
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  contactSales(@Body() dto: ContactSalesDto) {
    return this.signup.contactSales(dto);
  }

  @Post('signup')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  createSignup(@Body() dto: CreateSignupDto) {
    return this.signup.createSignup(dto);
  }

  @Post('signup/:signupId/payment')
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  startPayment(@Param('signupId') signupId: string) {
    return this.signup.startPayment(signupId);
  }

  @Post('signup/payment/verify')
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  verifyPayment(@Body() dto: VerifyPaymentDto) {
    return this.signup.verifyPayment(
      dto.signupId,
      dto.razorpayOrderId,
      dto.razorpayPaymentId,
      dto.razorpaySignature,
    );
  }

  @Post('signup/payment/mock')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  mockPayment(@Body() dto: MockPaymentDto) {
    return this.signup.confirmMockPayment(dto.signupId, dto.secret);
  }

  @Get('signup/credentials/:token')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  credentials(@Param('token') token: string) {
    return this.signup.revealCredentials(token);
  }

  @Post('razorpay/webhook')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  razorpayWebhook(
    @Req() req: Request & { rawBody?: Buffer },
    @Headers('x-razorpay-signature') signature: string,
  ) {
    const rawBody = req.rawBody?.toString('utf8') ?? '';
    return this.signup.handleRazorpayWebhook(rawBody, signature);
  }
}
