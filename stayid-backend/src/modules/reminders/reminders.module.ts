import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationDispatchModule } from '../../shared/notifications/notification-dispatch.module';
import { PaymentRemindersService } from './payment-reminders.service';

@Module({
  imports: [
    ScheduleModule.forRoot({
      cronJobs: !process.env.STAY_LOCAL_SLOT || process.env.STAY_LOCAL_SLOT === '1',
    }),
    NotificationDispatchModule,
  ],
  providers: [PaymentRemindersService],
})
export class RemindersModule {}
