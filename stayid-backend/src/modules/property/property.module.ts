import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PropertyController } from './controllers/property.controller';
import { OwnerController } from './controllers/owner.controller';
import { AdminSubOwnerController, SubOwnerController } from './controllers/sub-owner.controller';
import { PropertyRepository } from './repositories/property.repository';
import { SubOwnerRepository } from './repositories/sub-owner.repository';
import { PropertyService } from './services/property.service';
import { OccupancyService } from './services/occupancy.service';
import { SubOwnerService } from './services/sub-owner.service';
import { OwnerNotificationService } from './services/owner-notification.service';

@Module({
  imports: [AuthModule],
  controllers: [PropertyController, OwnerController, SubOwnerController, AdminSubOwnerController],
  providers: [
    PropertyService,
    PropertyRepository,
    OccupancyService,
    SubOwnerService,
    SubOwnerRepository,
    OwnerNotificationService,
  ],
  exports: [PropertyService, PropertyRepository, OccupancyService, SubOwnerService],
})
export class PropertyModule {}
