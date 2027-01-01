import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureGateway } from './api-gateway/gateway';
import { validateProductionSecurityConfig } from './config/production-security';

async function bootstrap() {
  validateProductionSecurityConfig();
  const app = await NestFactory.create(AppModule, { bufferLogs: true, rawBody: true });
  configureGateway(app);
  const port = process.env.PORT ?? 3000;
  if (process.env.STAY_LOCAL_SLOT) {
    await app.listen(port, '127.0.0.1');
  } else {
    await app.listen(port);
  }
  const docs =
    process.env.NODE_ENV === 'production' && process.env.SWAGGER_ENABLED !== 'true'
      ? `http://localhost:${port}/api/v1/health`
      : `http://localhost:${port}/api/docs`;
  // eslint-disable-next-line no-console
  console.log(`nexStayIn API ${docs}`);
}

bootstrap();
