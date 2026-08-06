
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from 'nestjs-pino';
import helmet from 'helmet';
import { json } from 'body-parser';
import { GracefulShutdownService } from './common/graceful-shutdown.service';
import { AllExceptionsFilter } from './common/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  // Безопасность
  app.use(helmet());
  app.enableCors({
    origin: process.env.ALLOWED_ORIGINS?.split(',') ?? (process.env.NODE_ENV === 'production' ? false : '*'),
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Idempotency-Key', 'X-Request-Id'],
  });
  app.use(json({ limit: '1mb' }));

  // Логирование и префикс
  app.useLogger(app.get(Logger));
  app.setGlobalPrefix('api/v1');

  // Глобальный фильтр ошибок (без утечки данных)
  app.useGlobalFilters(new AllExceptionsFilter());

  // Graceful shutdown
  const shutdownService = app.get(GracefulShutdownService);
  app.enableShutdownHooks();
  process.on('SIGTERM', async () => {
    await shutdownService.shutdown();
    await app.close();
    process.exit(0);
  });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();