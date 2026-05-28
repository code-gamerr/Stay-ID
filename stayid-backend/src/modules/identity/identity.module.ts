import { Module } from '@nestjs/common';
import { AadhaarCrypto } from '../../shared/crypto/aadhaar.crypto';
import { IdentityController } from './controllers/identity.controller';
import { IdentityRepository } from './repositories/identity.repository';
import { IdentityService } from './services/identity.service';

@Module({
  controllers: [IdentityController],
  providers: [IdentityService, IdentityRepository, AadhaarCrypto],
  exports: [IdentityService, IdentityRepository],
})
export class IdentityModule {}
