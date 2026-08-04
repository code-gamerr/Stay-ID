import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { DeviceTrustService } from '../../auth/services/device-trust.service';
import { AuthUser } from '../../../shared/types/auth-user';
import { PropertyService } from '../services/property.service';
import { OwnerNotificationService } from '../services/owner-notification.service';
import { SubOwnerService } from '../services/sub-owner.service';
import { UpdateOwnerProfileDto } from '../dto/update-owner-profile.dto';
import { UpdateOwnerSettingsDto } from '../dto/update-owner-settings.dto';
import { ChangeOwnerPasswordDto } from '../dto/change-owner-password.dto';

@Controller('owners/me')
export class OwnerController {
  constructor(
    private readonly properties: PropertyService,
    private readonly subOwners: SubOwnerService,
    private readonly deviceTrust: DeviceTrustService,
    private readonly ownerNotifications: OwnerNotificationService,
  ) {}

  @Get('profile')
  @Permissions('property:manage')
  async profile(@CurrentUser() user: AuthUser) {
    await this.subOwners.assertPrimaryOwner(user.sub);
    return this.properties.ownerProfile(user);
  }

  @Patch('profile')
  @Permissions('property:manage')
  async updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateOwnerProfileDto) {
    await this.subOwners.assertPrimaryOwner(user.sub);
    return this.properties.updateOwnerProfile(user, dto);
  }

  @Patch('settings')
  @Permissions('property:manage')
  async updateSettings(@CurrentUser() user: AuthUser, @Body() dto: UpdateOwnerSettingsDto) {
    await this.subOwners.assertPrimaryOwner(user.sub);
    return this.properties.updateOwnerSettings(user, dto);
  }

  @Post('change-password')
  changePassword(@CurrentUser() user: AuthUser, @Body() dto: ChangeOwnerPasswordDto) {
    return this.properties.changeOwnerPassword(user, dto);
  }

  @Get('notifications')
  @Permissions('property:manage')
  async listNotifications(@CurrentUser() user: AuthUser) {
    if (!user.ownerId) throw new Error('Owner scope required');
    return this.ownerNotifications.list(user.ownerId);
  }

  @Get('notifications/unread-count')
  @Permissions('property:manage')
  async unreadNotificationCount(@CurrentUser() user: AuthUser) {
    if (!user.ownerId) throw new Error('Owner scope required');
    return this.ownerNotifications.unreadCount(user.ownerId);
  }

  @Patch('notifications/read-all')
  @Permissions('property:manage')
  async markAllNotificationsRead(@CurrentUser() user: AuthUser) {
    if (!user.ownerId) throw new Error('Owner scope required');
    return this.ownerNotifications.markAllRead(user.ownerId);
  }

  @Patch('notifications/:notificationId/read')
  @Permissions('property:manage')
  async markNotificationRead(
    @CurrentUser() user: AuthUser,
    @Param('notificationId') notificationId: string,
  ) {
    if (!user.ownerId) throw new Error('Owner scope required');
    return this.ownerNotifications.markRead(user.ownerId, notificationId);
  }

  @Get('device-verifications')
  @Permissions('property:manage')
  async listDeviceVerifications(@CurrentUser() user: AuthUser) {
    await this.subOwners.assertPrimaryOwner(user.sub);
    if (!user.ownerId) throw new Error('Owner scope required');
    return this.deviceTrust.listPendingForOwner(user.ownerId);
  }

  @Post('device-verifications/:verificationId/approve')
  @Permissions('property:manage')
  async approveDevice(
    @CurrentUser() user: AuthUser,
    @Param('verificationId') verificationId: string,
  ) {
    await this.subOwners.assertPrimaryOwner(user.sub);
    if (!user.ownerId) throw new Error('Owner scope required');
    await this.deviceTrust.approve(verificationId, user.ownerId, user.sub);
    return { ok: true };
  }

  @Post('device-verifications/:verificationId/reject')
  @Permissions('property:manage')
  async rejectDevice(
    @CurrentUser() user: AuthUser,
    @Param('verificationId') verificationId: string,
  ) {
    await this.subOwners.assertPrimaryOwner(user.sub);
    if (!user.ownerId) throw new Error('Owner scope required');
    await this.deviceTrust.reject(verificationId, user.ownerId, user.sub);
    return { ok: true };
  }
}
