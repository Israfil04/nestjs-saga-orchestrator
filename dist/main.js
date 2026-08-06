"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const app_module_1 = require("./app.module");
const nestjs_pino_1 = require("nestjs-pino");
const helmet_1 = require("helmet");
const body_parser_1 = require("body-parser");
const graceful_shutdown_service_1 = require("./common/graceful-shutdown.service");
const http_exception_filter_1 = require("./common/http-exception.filter");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule, { bufferLogs: true });
    app.use((0, helmet_1.default)());
    app.enableCors({
        origin: process.env.ALLOWED_ORIGINS?.split(',') ?? (process.env.NODE_ENV === 'production' ? false : '*'),
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Idempotency-Key', 'X-Request-Id'],
    });
    app.use((0, body_parser_1.json)({ limit: '1mb' }));
    app.useLogger(app.get(nestjs_pino_1.Logger));
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new http_exception_filter_1.AllExceptionsFilter());
    const shutdownService = app.get(graceful_shutdown_service_1.GracefulShutdownService);
    app.enableShutdownHooks();
    process.on('SIGTERM', async () => {
        await shutdownService.shutdown();
        await app.close();
        process.exit(0);
    });
    await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
//# sourceMappingURL=main.js.map