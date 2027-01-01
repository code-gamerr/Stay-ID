import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppConfigModule } from './config/config.module';
import { PrismaModule } from './database/prisma.module';
import { MediaModule } from './shared/media/media.module';
import { MonitoringModule } from './monitoring/monitoring.module';
import { QueueModule } from './queue/queue.module';
import { AuditModule as SharedAuditModule } from './shared/audit/audit.module';
import { NotificationDispatchModule } from './shared/notifications/notification-dispatch.module';
import { AuthModule } from './modules/auth/auth.module';
import { IdentityModule } from './modules/identity/identity.module';
import { PropertyModule } from './modules/property/property.module';
import { StayModule } from './modules/stay/stay.module';
import { ThreatModule } from './modules/threat/threat.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { AdminModule } from './modules/admin/admin.module';
import { OperationsModule } from './modules/operations/operations.module';
import { BillingModule } from './modules/billing/billing.module';
import { AutomationModule } from './modules/automation/automation.module';
import { CommunicationModule } from './modules/communication/communication.module';
import { AuditModule } from './modules/audit/audit.module';
import { SignupModule } from './modules/signup/signup.module';
import { TenantModule } from './modules/tenant/tenant.module';
import { RemindersModule } from './modules/reminders/reminders.module';
import { HealthController } from './api-gateway/routes/health.controller';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import { RoleGuard } from './modules/auth/guards/role.guard';

@Module({
  imports: [
    AppConfigModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,
    MediaModule,
    NotificationDispatchModule,
    SharedAuditModule,
    MonitoringModule,
    QueueModule,
    AuthModule,
    IdentityModule,
    PropertyModule,
    StayModule,
    ThreatModule,
    DashboardModule,
    AdminModule,
    OperationsModule,
    BillingModule,
    AutomationModule,
    CommunicationModule,
    AuditModule,
    SignupModule,
    TenantModule,
    RemindersModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RoleGuard },
  ],
})
export class AppModule {}
