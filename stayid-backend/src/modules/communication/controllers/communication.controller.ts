import { Body, Controller, Get, Post } from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AuthUser } from '../../../shared/types/auth-user';
import { CommunicationService } from '../services/communication.service';

@Controller('communication')
export class CommunicationController {
  constructor(private readonly comms: CommunicationService) {}

  @Get('announcements')
  @Permissions('property:manage')
  list(@CurrentUser() user: AuthUser) {
    return this.comms.listAnnouncements(user);
  }

  @Post('announcements')
  @Permissions('property:manage')
  create(@Body() body: { title: string; body: string; propertyId?: string }, @CurrentUser() user: AuthUser) {
    return this.comms.createAnnouncement(body, user);
  }
}
