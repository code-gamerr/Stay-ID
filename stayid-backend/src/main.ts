import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureGateway } from './api-gateway/gateway';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true, rawBody: true });
  configureGateway(app);
  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`StayID API http://localhost:${port}/api/docs`);
}

bootstrap();
