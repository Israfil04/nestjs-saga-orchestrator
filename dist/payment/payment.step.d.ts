import { SagaStep, OrderRef } from '../saga/step.interface';
import { PaymentAdapter } from './payment.adapter';
export declare class PaymentStep implements SagaStep {
    private readonly paymentAdapter;
    name: string;
    successStatus: string;
    constructor(paymentAdapter: PaymentAdapter);
    execute(order: OrderRef): Promise<string | null>;
    compensate(orderId: string, externalId?: string): Promise<void>;
}
