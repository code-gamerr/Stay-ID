import { StayPaymentService } from './services/stay-payment.service';
import { Module } from '@nestjs/common';
import { SignupModule } from '../signup/signup.module';
import { PropertyModule } from '../property/property.module';
import { TenantModule } from '../tenant/tenant.module';
import { StayController } from './controllers/stay.controller';
import { PaymentsController } from './controllers/payments.controller';
import { StayRepository } from './repositories/stay.repository';
import { CheckinService } from './services/checkin.service';
import { CheckoutService } from './services/checkout.service';
import { CheckoutSettlementService } from './services/checkout-settlement.service';
import { StayQueryService } from './services/stay-query.service';

import { TransferStayService } from './services/transfer-stay.service';

@Module({
  imports: [PropertyModule, SignupModule, TenantModule],
  controllers: [StayController, PaymentsController],
  providers: [
    StayRepository,
    CheckinService,
    CheckoutService,
    CheckoutSettlementService,
    StayQueryService,
    StayPaymentService,
    TransferStayService,
  ],
})
export class StayModule {}
