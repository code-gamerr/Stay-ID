import { Module } from '@nestjs/common';
import { AdminOwnersRepository } from '../admin/repositories/admin-owners.repository';
import { AdminSignupController } from './controllers/admin-signup.controller';
import { PublicSignupController } from './controllers/public-signup.controller';
import { GoogleSheetsService } from './services/google-sheets.service';
import { PaymentService } from './services/payment.service';
import { SignupService } from './services/signup.service';
import { SubscriptionPlanService } from './services/subscription-plan.service';
import { PlatformPreviewService } from './services/platform-preview.service';

@Module({
  controllers: [PublicSignupController, AdminSignupController],
  providers: [
    SignupService,
    SubscriptionPlanService,
    PlatformPreviewService,
    GoogleSheetsService,
    PaymentService,
    AdminOwnersRepository,
  ],
  exports: [SignupService, PaymentService],
})
export class SignupModule {}
