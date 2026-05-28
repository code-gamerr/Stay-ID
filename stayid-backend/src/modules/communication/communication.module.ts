import { Module } from '@nestjs/common';
import { CommunicationController } from './controllers/communication.controller';
import { CommunicationService } from './services/communication.service';

@Module({
  controllers: [CommunicationController],
  providers: [CommunicationService],
})
export class CommunicationModule {}
