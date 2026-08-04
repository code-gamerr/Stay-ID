import { Body, Controller, Get, Param, Patch, Post, Req, ForbiddenException } from '@nestjs/common';
import { Request } from 'express';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AuthUser } from '../../../shared/types/auth-user';
import { CreateSubOwnerDto } from '../dto/create-sub-owner.dto';
import { UpdateSubOwnerDto } from '../dto/update-sub-owner.dto';
import { SubOwnerService } from '../services/sub-owner.service';

@Controller('owners/me/sub-owners')
export class SubOwnerController {
  constructor(private readonly subOwners: SubOwnerService) {}

  @Get('access-modules')
  @Permissions('property:manage')
  async accessModules(@CurrentUser() user: AuthUser) {
    await this.subOwners.assertPrimaryOwner(user.sub);
    return this.subOwners.listAccessModules();
  }

  @Get()
  @Permissions('property:manage')
  async list(@CurrentUser() user: AuthUser) {
    await this.subOwners.assertPrimaryOwner(user.sub);
    if (!user.ownerId) throw new ForbiddenException('Owner scope required');
    return this.subOwners.listForOwner(user.ownerId);
  }

  @Post()
  @Permissions('property:manage')
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateSubOwnerDto) {
    await this.subOwners.assertPrimaryOwner(user.sub);
    if (!user.ownerId) throw new ForbiddenException('Owner scope required');
    return this.subOwners.createForOwner(user.ownerId, dto, user.sub);
  }

  @Patch(':subOwnerId')
  @Permissions('property:manage')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('subOwnerId') subOwnerId: string,
    @Body() dto: UpdateSubOwnerDto,
  ) {
    await this.subOwners.assertPrimaryOwner(user.sub);
    if (!user.ownerId) throw new ForbiddenException('Owner scope required');
    return this.subOwners.updateForOwner(user.ownerId, subOwnerId, dto, user.sub);
  }
}

@Controller('admin/owners/:ownerId/sub-owners')
export class AdminSubOwnerController {
  constructor(private readonly subOwners: SubOwnerService) {}

  @Get('access-modules')
  @Permissions('admin:owners')
  accessModules() {
    return this.subOwners.listAccessModules();
  }

  @Get()
  @Permissions('admin:owners')
  list(@Param('ownerId') ownerId: string) {
    return this.subOwners.listForOwner(ownerId);
  }

  @Post()
  @Permissions('admin:owners')
  create(
    @Param('ownerId') ownerId: string,
    @Body() dto: CreateSubOwnerDto,
    @Req() req: Request,
  ) {
    const actor = req.user as { sub?: string };
    return this.subOwners.createForOwner(ownerId, dto, actor?.sub);
  }

  @Patch(':subOwnerId')
  @Permissions('admin:owners')
  update(
    @Param('ownerId') ownerId: string,
    @Param('subOwnerId') subOwnerId: string,
    @Body() dto: UpdateSubOwnerDto,
    @Req() req: Request,
  ) {
    const actor = req.user as { sub?: string };
    return this.subOwners.updateForOwner(ownerId, subOwnerId, dto, actor?.sub);
  }
}
