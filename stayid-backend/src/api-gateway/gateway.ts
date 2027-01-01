import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { HttpExceptionFilter } from './filters/http-exception.filter';
import { ResponseInterceptor } from './interceptors/response.interceptor';

function shouldEnableSwagger(): boolean {
  if (process.env.SWAGGER_ENABLED === 'true') return true;
  if (process.env.SWAGGER_ENABLED === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}

function resolveCorsOrigin(): boolean | string | string[] {
  const configured = process.env.CORS_ORIGIN?.split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (configured?.length) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('CORS_ORIGIN must be set in production');
  }
  return true;
}

function configureWebSpa(expressApp: NestExpressApplication) {
  if (process.env.SERVE_WEB !== 'true') return;

  const webRoot = join(process.cwd(), 'public', 'web');
  const indexHtml = join(webRoot, 'index.html');
  if (!existsSync(indexHtml)) return;

  expressApp.useStaticAssets(webRoot, { index: false });

  const http = expressApp.getHttpAdapter().getInstance();
  http.get(/^(?!\/api\/).*/, (req: { method: string; path: string }, res: { sendFile: (p: string) => void }, next: () => void) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(indexHtml);
  });
}

export function configureGateway(app: INestApplication) {
  const expressApp = app as NestExpressApplication;
  const isProd = process.env.NODE_ENV === 'production';
  app.use(cookieParser());
  app.use(
    helmet({
      // Allowlist third parties the SPA actually uses (Google Fonts + Razorpay checkout).
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'default-src': ["'self'"],
          'base-uri': ["'self'"],
          'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com'],
          'form-action': ["'self'"],
          'frame-ancestors': ["'self'"],
          'frame-src': ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
          'img-src': [
            "'self'",
            'data:',
            'blob:',
            'https://api.razorpay.com',
            'https://checkout.razorpay.com',
            'https://rzp.io',
          ],
          'object-src': ["'none'"],
          'script-src': ["'self'", 'https://checkout.razorpay.com'],
          'script-src-attr': ["'none'"],
          // Framer Motion / Vite inject inline styles; keep unsafe-inline until nonces are wired.
          'style-src': ["'self'", 'https://fonts.googleapis.com', "'unsafe-inline'"],
          'connect-src': [
            "'self'",
            'https://api.razorpay.com',
            'https://lumberjack.razorpay.com',
            'https://checkout.razorpay.com',
          ],
          'worker-src': ["'self'", 'blob:'],
          ...(isProd ? { 'upgrade-insecure-requests': [] } : { 'upgrade-insecure-requests': null }),
        },
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'same-origin' },
    }),
  );
  // Helmet 7 types omit permissionsPolicy; set feature policy explicitly.
  app.use((_req: Request, res: Response, next: NextFunction) => {
    if (!isProd && process.env.STAY_LOCAL_SLOT) {
      res.setHeader('X-Stay-Worker', process.env.STAY_LOCAL_SLOT);
    }
    res.setHeader(
      'Permissions-Policy',
      'camera=(self), microphone=(), geolocation=(), payment=(self), usb=(), interest-cohort=()',
    );
    next();
  });
  app.enableCors({
    origin: resolveCorsOrigin(),
    credentials: true,
  });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());

  if (shouldEnableSwagger()) {
    const config = new DocumentBuilder()
      .setTitle('nexStayIn Enterprise API')
      .setDescription('Identity, stay lifecycle, trust, threat, and rental infrastructure')
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));
  }

  configureWebSpa(expressApp);

  return app;
}
