import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { Request } from 'express';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';
import { AadhaarSearchDto } from '../dto/aadhaar-search.dto';
import { RegisterTenantDto } from '../dto/register-tenant.dto';
import { UpdateTenantDto } from '../dto/update-tenant.dto';
import { UploadDocumentDto } from '../dto/upload-document.dto';
import { IdentityService } from '../services/identity.service';

function mediaViewer(user: AuthUser) {
  return { ownerId: isAdmin(user) ? undefined : user.ownerId ?? undefined, isAdmin: isAdmin(user) };
}

@Controller('identity')
export class IdentityController {
  constructor(private readonly identity: IdentityService) {}

  @Post('aadhaar-search')
  @Permissions('identity:read')
  search(@Body() dto: AadhaarSearchDto, @CurrentUser() user: AuthUser) {
    return this.identity.searchByAadhaar(dto.aadhaar, mediaViewer(user));
  }

  @Post('tenants')
  @Permissions('identity:write')
  register(@Body() dto: RegisterTenantDto, @Req() req: Request, @CurrentUser() user: AuthUser) {
    const actor = req.user as { sub?: string } | undefined;
    return this.identity.register(dto, actor?.sub, mediaViewer(user));
  }

  @Get('tenants/:userId/summary')
  @Permissions('identity:read')
  summary(@Param('userId') userId: string, @CurrentUser() user: AuthUser) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    return this.identity.getSummary(userId, ownerId, isAdmin(user));
  }

  @Get('tenants/:userId/accommodation-history')
  @Permissions('identity:read')
  accommodationHistory(@Param('userId') userId: string, @CurrentUser() user: AuthUser) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    return this.identity.getAccommodationHistory(userId, ownerId);
  }

  @Get('tenants/:userId/payment-summary')
  @Permissions('identity:read')
  paymentSummary(@Param('userId') userId: string, @CurrentUser() user: AuthUser) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    return this.identity.getTenantPaymentSummary(userId, ownerId);
  }

  @Patch('tenants/:userId')
  @Permissions('identity:write')
  update(@Param('userId') userId: string, @Body() dto: UpdateTenantDto, @CurrentUser() user: AuthUser) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    return this.identity.updateTenant(userId, dto, user.sub, ownerId);
  }

  @Post('tenants/:userId/documents')
  @Permissions('identity:write')
  uploadDocument(
    @Param('userId') userId: string,
    @Body() dto: UploadDocumentDto,
    @Req() req: Request,
    @CurrentUser() user: AuthUser,
  ) {
    const actor = req.user as { sub?: string } | undefined;
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    return this.identity.uploadDocument(userId, dto, actor?.sub, ownerId, isAdmin(user));
  }
}
