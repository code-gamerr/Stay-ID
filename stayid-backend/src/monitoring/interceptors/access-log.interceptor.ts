import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AccessLogInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<{
      method?: string;
      url?: string;
      ip?: string;
      headers?: Record<string, string | string[] | undefined>;
      user?: { sub?: string };
    }>();
    const res = context.switchToHttp().getResponse<{ statusCode?: number }>();
    const start = Date.now();
    const path = req.url?.split('?')[0] ?? '/';

    if (path.includes('/metrics') || path.includes('/health')) {
      return next.handle();
    }

    return next.handle().pipe(
      tap({
        next: () => void this.write(req, path, res.statusCode ?? 200, Date.now() - start),
        error: () => void this.write(req, path, res.statusCode ?? 500, Date.now() - start),
      }),
    );
  }

  private write(
    req: { method?: string; ip?: string; headers?: Record<string, string | string[] | undefined>; user?: { sub?: string } },
    path: string,
    statusCode: number,
    latencyMs: number,
  ) {
    this.prisma.accessLog
      .create({
        data: {
          actorAuthUserId: req.user?.sub,
          method: req.method ?? 'GET',
          path,
          statusCode,
          latencyMs,
          ipAddress: req.ip,
          userAgent: typeof req.headers?.['user-agent'] === 'string' ? req.headers['user-agent'] : undefined,
        },
      })
      .catch(() => undefined);
  }
}
