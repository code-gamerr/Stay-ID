import { Module } from '@nestjs/common';
import { AutomationController } from './controllers/automation.controller';
import { AutomationService } from './services/automation.service';

@Module({
  controllers: [AutomationController],
  providers: [AutomationService],
})
export class AutomationModule {}
