import { Global, Module } from '@nestjs/common';
import { RabbitMqService } from './queue';

@Global()
@Module({
  providers: [RabbitMqService],
  exports: [RabbitMqService],
})
export class QueueModule {}
