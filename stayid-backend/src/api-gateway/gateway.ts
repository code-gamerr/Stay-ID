import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import helmet from 'helmet';
import { HttpExceptionFilter } from './filters/http-exception.filter';
import { ResponseInterceptor } from './interceptors/response.interceptor';

function shouldEnableSwagger(): boolean {
  if (process.env.SWAGGER_ENABLED === 'true') return true;
  if (process.env.SWAGGER_ENABLED === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}

function configureWebSpa(expressApp: NestExpressApplication) {
  if (process.env.SERVE_WEB !== 'true') return;

  const webRoot = join(process.cwd(), 'public', 'web');
  const indexHtml = join(webRoot, 'index.html');
  if (!existsSync(indexHtml)) return;

  expressApp.useStaticAssets(webRoot, { index: false });

  const http = expressApp.getHttpAdapter().getInstance();
  http.get(/^(?!\/api\/|\/uploads\/).*/, (req: { method: string; path: string }, res: { sendFile: (p: string) => void }, next: () => void) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
    res.sendFile(indexHtml);
  });
}

export function configureGateway(app: INestApplication) {
  const expressApp = app as NestExpressApplication;
  expressApp.useStaticAssets(join(process.cwd(), 'uploads'), { prefix: '/uploads' });
  app.use(helmet());
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',').map((o) => o.trim()).filter(Boolean) ?? true,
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
      .setTitle('StayID Enterprise API')
      .setDescription('Identity, stay lifecycle, trust, threat, and rental infrastructure')
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));
  }

  configureWebSpa(expressApp);

  return app;
}
