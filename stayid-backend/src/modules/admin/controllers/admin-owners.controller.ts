import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { Request } from 'express';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { CreateOwnerAccountDto } from '../dto/create-owner-account.dto';
import { UpdateOwnerAccountDto } from '../dto/update-owner-account.dto';
import { OwnerProvisioningService } from '../services/owner-provisioning.service';

@Controller('admin/owners')
export class AdminOwnersController {
  constructor(private readonly owners: OwnerProvisioningService) {}

  @Get()
  @Permissions('admin:owners')
  list() {
    return this.owners.list();
  }

  @Post()
  @Permissions('admin:owners')
  create(@Body() dto: CreateOwnerAccountDto, @Req() req: Request) {
    const user = req.user as { sub?: string };
    return this.owners.provision(dto, user?.sub);
  }

  @Patch(':ownerId')
  @Permissions('admin:owners')
  update(
    @Param('ownerId') ownerId: string,
    @Body() dto: UpdateOwnerAccountDto,
    @Req() req: Request,
  ) {
    const user = req.user as { sub?: string };
    return this.owners.update(ownerId, dto, user?.sub);
  }
}
