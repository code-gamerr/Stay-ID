import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AuthUser } from '../../../shared/types/auth-user';
import { CreateComplaintDto, CreateMaintenanceDto, UpdateComplaintStatusDto } from '../dto/operations.dto';
import { OperationsService } from '../services/operations.service';

@Controller('operations')
export class OperationsController {
  constructor(private readonly ops: OperationsService) {}

  @Get('complaint-categories')
  @Permissions('property:manage')
  categories() {
    return this.ops.categories();
  }

  @Get('complaints')
  @Permissions('property:manage')
  listComplaints(@Query('propertyId') propertyId: string | undefined, @CurrentUser() user: AuthUser) {
    return this.ops.listComplaints(user, propertyId);
  }

  @Get('complaints/open-count')
  @Permissions('property:manage')
  countOpenComplaints(@CurrentUser() user: AuthUser) {
    return this.ops.countOpenComplaints(user);
  }

  @Post('complaints')
  @Permissions('property:manage')
  createComplaint(@Body() dto: CreateComplaintDto, @CurrentUser() user: AuthUser) {
    return this.ops.createComplaint(dto, user);
  }

  @Patch('complaints/:complaintId/status')
  @Permissions('property:manage')
  updateComplaint(
    @Param('complaintId') complaintId: string,
    @Body() dto: UpdateComplaintStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.ops.updateComplaintStatus(complaintId, dto, user);
  }

  @Get('maintenance')
  @Permissions('property:manage')
  listMaintenance(@Query('propertyId') propertyId: string | undefined, @CurrentUser() user: AuthUser) {
    return this.ops.listMaintenance(user, propertyId);
  }

  @Post('maintenance')
  @Permissions('property:manage')
  createMaintenance(@Body() dto: CreateMaintenanceDto, @CurrentUser() user: AuthUser) {
    return this.ops.createMaintenance(dto, user);
  }
}
