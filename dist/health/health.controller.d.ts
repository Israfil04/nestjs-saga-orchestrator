import { PrismaService } from '../prisma/prisma.service';
import { HealthCheckService, PrismaHealthIndicator } from '@nestjs/terminus';
import { GracefulShutdownService } from '../common/graceful-shutdown.service';
export declare class HealthController {
    private health;
    private prisma;
    private prismaService;
    private shutdownService;
    constructor(health: HealthCheckService, prisma: PrismaHealthIndicator, prismaService: PrismaService, shutdownService: GracefulShutdownService);
    liveness(): {
        status: string;
    };
    readiness(): Promise<import("@nestjs/terminus").HealthCheckResult<import("@nestjs/terminus").HealthIndicatorResult<string, import("@nestjs/terminus").HealthIndicatorStatus, Record<string, any>> & import("@nestjs/terminus").HealthIndicatorResult<"database">, Partial<import("@nestjs/terminus").HealthIndicatorResult<string, import("@nestjs/terminus").HealthIndicatorStatus, Record<string, any>> & import("@nestjs/terminus").HealthIndicatorResult<"database">>, Partial<import("@nestjs/terminus").HealthIndicatorResult<string, import("@nestjs/terminus").HealthIndicatorStatus, Record<string, any>> & import("@nestjs/terminus").HealthIndicatorResult<"database">>>> | {
        status: string;
    };
}
