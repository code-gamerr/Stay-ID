import { Controller, Get } from '@nestjs/common';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AdminModerationService } from '../services/admin-moderation.service';

@Controller('admin/moderation')
export class AdminModerationController {
  constructor(private readonly moderation: AdminModerationService) {}

  @Get('property-house-feedback')
  @Permissions('admin:owners')
  propertyHouseFeedback() {
    return this.moderation.listPropertyHouseFeedback();
  }

  @Get('property-checkout-feedback')
  @Permissions('admin:owners')
  propertyCheckoutFeedback() {
    return this.moderation.listPropertyCheckoutFeedback();
  }

  @Get('owner-quality')
  @Permissions('admin:owners')
  ownerQuality() {
    return this.moderation.listOwnerQualityScores();
  }
}
