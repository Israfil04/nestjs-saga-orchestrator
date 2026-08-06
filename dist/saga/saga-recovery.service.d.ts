import { OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SagaOrchestrator } from './saga-orchestrator.service';
export declare class SagaRecoveryService implements OnModuleInit {
    private readonly prisma;
    private readonly orchestrator;
    private readonly logger;
    constructor(prisma: PrismaService, orchestrator: SagaOrchestrator);
    onModuleInit(): Promise<void>;
    private recoverPendingSagas;
}
