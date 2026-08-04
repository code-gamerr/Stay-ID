import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { IdentityModule } from '../identity/identity.module';
import { SignupModule } from '../signup/signup.module';
import { NotificationDispatchModule } from '../../shared/notifications/notification-dispatch.module';
import { TenantAuthController, TenantController } from './controllers/tenant.controller';
import { TenantAuthService } from './services/tenant-auth.service';
import { TenantLifecycleService } from './services/tenant-lifecycle.service';
import { TenantService } from './services/tenant.service';

@Module({
  imports: [
    AuthModule,
    IdentityModule,
    SignupModule,
    NotificationDispatchModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow('JWT_SECRET'),
        signOptions: { expiresIn: config.get('JWT_EXPIRES_IN') ?? '15m' },
      }),
    }),
  ],
  controllers: [TenantAuthController, TenantController],
  providers: [TenantAuthService, TenantService, TenantLifecycleService],
  exports: [TenantAuthService, TenantService, TenantLifecycleService],
})
export class TenantModule {}
