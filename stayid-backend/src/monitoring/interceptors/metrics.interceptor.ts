import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metrics: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<{ method?: string; route?: { path?: string }; url?: string }>();
    const res = context.switchToHttp().getResponse<{ statusCode?: number }>();
    const method = req.method ?? 'UNKNOWN';
    const route = req.route?.path ?? req.url ?? 'unknown';
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const status = String(res.statusCode ?? 200);
          this.metrics.httpRequests.inc({ method, route, status });
          this.metrics.httpDuration.observe({ method, route }, Date.now() - start);
        },
        error: () => {
          const status = String(res.statusCode ?? 500);
          this.metrics.httpRequests.inc({ method, route, status });
          this.metrics.httpDuration.observe({ method, route }, Date.now() - start);
        },
      }),
    );
  }
}
