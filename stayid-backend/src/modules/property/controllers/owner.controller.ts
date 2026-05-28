import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AuthUser } from '../../../shared/types/auth-user';
import { PropertyService } from '../services/property.service';
import { UpdateOwnerProfileDto } from '../dto/update-owner-profile.dto';
import { UpdateOwnerSettingsDto } from '../dto/update-owner-settings.dto';
import { ChangeOwnerPasswordDto } from '../dto/change-owner-password.dto';

@Controller('owners/me')
export class OwnerController {
  constructor(private readonly properties: PropertyService) {}

  @Get('profile')
  @Permissions('property:manage')
  profile(@CurrentUser() user: AuthUser) {
    return this.properties.ownerProfile(user);
  }

  @Patch('profile')
  @Permissions('property:manage')
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateOwnerProfileDto) {
    return this.properties.updateOwnerProfile(user, dto);
  }

  @Patch('settings')
  @Permissions('property:manage')
  updateSettings(@CurrentUser() user: AuthUser, @Body() dto: UpdateOwnerSettingsDto) {
    return this.properties.updateOwnerSettings(user, dto);
  }

  @Post('change-password')
  @Permissions('property:manage')
  changePassword(@CurrentUser() user: AuthUser, @Body() dto: ChangeOwnerPasswordDto) {
    return this.properties.changeOwnerPassword(user, dto);
  }
}
