import { PrismaService } from '../prisma/prisma.service';
import { PaymentStep } from '../payment/payment.step';
import { StockStep } from '../stock/stock.step';
import { DeliveryStep } from '../delivery/delivery.step';
import { SagaExecutionTracker } from './saga-execution-tracker.service';
export declare class SagaOrchestrator {
    private readonly prisma;
    private readonly tracker;
    private readonly logger;
    private readonly instanceId;
    private steps;
    constructor(prisma: PrismaService, tracker: SagaExecutionTracker, paymentStep: PaymentStep, stockStep: StockStep, deliveryStep: DeliveryStep);
    execute(orderId: string): Promise<void>;
    private _execute;
    private compensateRemaining;
    private acquireLock;
    private releaseLock;
}
