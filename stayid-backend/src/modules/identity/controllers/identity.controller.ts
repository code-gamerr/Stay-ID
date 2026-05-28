import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { Request } from 'express';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AadhaarSearchDto } from '../dto/aadhaar-search.dto';
import { RegisterTenantDto } from '../dto/register-tenant.dto';
import { UpdateTenantDto } from '../dto/update-tenant.dto';
import { UploadDocumentDto } from '../dto/upload-document.dto';
import { IdentityService } from '../services/identity.service';

@Controller('identity')
export class IdentityController {
  constructor(private readonly identity: IdentityService) {}

  @Post('aadhaar-search')
  @Permissions('identity:read')
  search(@Body() dto: AadhaarSearchDto) {
    return this.identity.searchByAadhaar(dto.aadhaar);
  }

  @Post('tenants')
  @Permissions('identity:write')
  register(@Body() dto: RegisterTenantDto, @Req() req: Request) {
    const user = req.user as { sub?: string } | undefined;
    return this.identity.register(dto, user?.sub);
  }

  @Get('tenants/:userId/summary')
  @Permissions('identity:read')
  summary(@Param('userId') userId: string) {
    return this.identity.getSummary(userId);
  }

  @Patch('tenants/:userId')
  @Permissions('identity:write')
  update(@Param('userId') userId: string, @Body() dto: UpdateTenantDto, @Req() req: Request) {
    const user = req.user as { sub?: string } | undefined;
    return this.identity.updateTenant(userId, dto, user?.sub);
  }

  @Post('tenants/:userId/documents')
  @Permissions('identity:write')
  uploadDocument(
    @Param('userId') userId: string,
    @Body() dto: UploadDocumentDto,
    @Req() req: Request,
  ) {
    const user = req.user as { sub?: string } | undefined;
    return this.identity.uploadDocument(userId, dto, user?.sub);
  }
}
