import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
export declare class PaymentAdapter {
    private readonly httpService;
    private readonly config;
    private readonly breaker;
    private readonly retryPolicy;
    constructor(httpService: HttpService, config: ConfigService);
    charge(orderId: string, userId: string, amount: number): Promise<{
        transactionId: string;
    }>;
    refund(transactionId: string): Promise<void>;
}
