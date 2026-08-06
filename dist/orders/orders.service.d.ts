import { PrismaService } from '../prisma/prisma.service';
import { SagaOrchestrator } from '../saga/saga-orchestrator.service';
import { CreateOrderDto } from './dto/create-order.dto';
export declare class OrdersService {
    private readonly prisma;
    private readonly sagaOrchestrator;
    private readonly logger;
    constructor(prisma: PrismaService, sagaOrchestrator: SagaOrchestrator);
    create(dto: CreateOrderDto, idempotencyKey?: string): Promise<{
        orderId: any;
        status: any;
    }>;
}
