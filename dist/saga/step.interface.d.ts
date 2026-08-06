export interface OrderRef {
    id: string;
    userId: string;
    amount: number | string;
    status?: string;
    version?: number;
    [key: string]: unknown;
}
export interface SagaStep {
    name: string;
    successStatus: string;
    execute(order: OrderRef): Promise<string | null>;
    compensate(orderId: string, externalId?: string): Promise<void>;
}
