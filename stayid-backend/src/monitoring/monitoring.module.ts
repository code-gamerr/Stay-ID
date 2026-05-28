import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { MetricsService } from './metrics/metrics.service';
import { MetricsInterceptor } from './interceptors/metrics.interceptor';
import { AccessLogInterceptor } from './interceptors/access-log.interceptor';

@Global()
@Module({
  providers: [
    MetricsService,
    { provide: APP_INTERCEPTOR, useClass: MetricsInterceptor },
    { provide: APP_INTERCEPTOR, useClass: AccessLogInterceptor },
  ],
  exports: [MetricsService],
})
export class MonitoringModule {}
