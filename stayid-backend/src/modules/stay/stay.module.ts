import { Module } from '@nestjs/common';
import { PropertyModule } from '../property/property.module';
import { StayController } from './controllers/stay.controller';
import { PaymentsController } from './controllers/payments.controller';
import { StayRepository } from './repositories/stay.repository';
import { CheckinService } from './services/checkin.service';
import { CheckoutService } from './services/checkout.service';
import { StayQueryService } from './services/stay-query.service';

@Module({
  imports: [PropertyModule],
  controllers: [StayController, PaymentsController],
  providers: [StayRepository, CheckinService, CheckoutService, StayQueryService],
})
export class StayModule {}
