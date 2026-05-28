import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminDbController } from './controllers/admin-db.controller';
import { AdminOwnersController } from './controllers/admin-owners.controller';
import { AdminDbRepository } from './repositories/admin-db.repository';
import { AdminOwnersRepository } from './repositories/admin-owners.repository';
import { AdminDbService } from './services/admin-db.service';
import { OwnerProvisioningService } from './services/owner-provisioning.service';

@Module({
  imports: [AuthModule],
  controllers: [AdminOwnersController, AdminDbController],
  providers: [AdminOwnersRepository, OwnerProvisioningService, AdminDbRepository, AdminDbService],
})
export class AdminModule {}
