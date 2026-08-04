import { Global, Module } from '@nestjs/common';
import { NotificationDispatchService } from './notification-dispatch.service';

@Global()
@Module({
  providers: [NotificationDispatchService],
  exports: [NotificationDispatchService],
})
export class NotificationDispatchModule {}
