import { Module } from '@nestjs/common';
import { PropertyController } from './controllers/property.controller';
import { OwnerController } from './controllers/owner.controller';
import { PropertyRepository } from './repositories/property.repository';
import { PropertyService } from './services/property.service';
import { OccupancyService } from './services/occupancy.service';

@Module({
  controllers: [PropertyController, OwnerController],
  providers: [PropertyService, PropertyRepository, OccupancyService],
  exports: [PropertyService, PropertyRepository, OccupancyService],
})
export class PropertyModule {}
