import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { IdentityModule } from '../identity/identity.module';
import { AdminModerationController } from './controllers/admin-moderation.controller';
import { AdminSupportController } from './controllers/admin-support.controller';
import { AdminPropertiesController } from './controllers/admin-properties.controller';
import { AdminDbController } from './controllers/admin-db.controller';
import { AdminOwnersController } from './controllers/admin-owners.controller';
import { AdminVerificationController } from './controllers/admin-verification.controller';
import { AdminDbRepository } from './repositories/admin-db.repository';
import { AdminOwnersRepository } from './repositories/admin-owners.repository';
import { AdminDbService } from './services/admin-db.service';
import { OwnerProvisioningService } from './services/owner-provisioning.service';

import { AdminModerationService } from './services/admin-moderation.service';
import { AdminSupportService } from './services/admin-support.service';
import { AdminPropertiesService } from './services/admin-properties.service';

import { AdminSubscriptionController } from './controllers/admin-subscription.controller';
import { AdminSubscriptionService } from './services/admin-subscription.service';

@Module({
  imports: [AuthModule, IdentityModule],
  controllers: [
    AdminOwnersController,
    AdminPropertiesController,
    AdminSubscriptionController,
    AdminDbController,
    AdminVerificationController,
    AdminModerationController,
    AdminSupportController,
  ],
  providers: [
    AdminOwnersRepository,
    OwnerProvisioningService,
    AdminDbRepository,
    AdminDbService,
    AdminPropertiesService,
    AdminSubscriptionService,
    AdminModerationService,
    AdminSupportService,
  ],
})
export class AdminModule {}
