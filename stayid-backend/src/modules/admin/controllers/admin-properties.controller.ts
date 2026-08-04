import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AdminPropertiesService } from '../services/admin-properties.service';
import { UpdateAdminPropertyDto } from '../dto/update-admin-property.dto';

@Controller('admin/properties')
export class AdminPropertiesController {
  constructor(private readonly properties: AdminPropertiesService) {}

  @Get()
  @Permissions('admin:owners')
  list() {
    return this.properties.list();
  }

  @Patch(':propertyId')
  @Permissions('admin:owners')
  update(@Param('propertyId') propertyId: string, @Body() dto: UpdateAdminPropertyDto) {
    return this.properties.update(propertyId, dto);
  }
}
