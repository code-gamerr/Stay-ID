import { Module } from '@nestjs/common';
import { PropertyModule } from '../property/property.module';
import { OperationsController } from './controllers/operations.controller';
import { OperationsRepository } from './repositories/operations.repository';
import { OperationsService } from './services/operations.service';

@Module({
  imports: [PropertyModule],
  controllers: [OperationsController],
  providers: [OperationsRepository, OperationsService],
})
export class OperationsModule {}
