import { Body, Controller, Get, Param, Patch, Req } from '@nestjs/common';
import { Request } from 'express';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { PatchTenantVerificationDto } from '../../identity/dto/patch-tenant-verification.dto';
import { IdentityService } from '../../identity/services/identity.service';

@Controller('admin/verifications')
export class AdminVerificationController {
  constructor(private readonly identity: IdentityService) {}

  @Get()
  @Permissions('admin:owners')
  listQueue() {
    return this.identity.listVerificationQueue();
  }

  @Patch(':userId')
  @Permissions('admin:owners')
  patch(
    @Param('userId') userId: string,
    @Body() dto: PatchTenantVerificationDto,
    @Req() req: Request,
  ) {
    const user = req.user as { sub?: string } | undefined;
    return this.identity.patchTenantVerification(userId, dto, user?.sub);
  }
}
