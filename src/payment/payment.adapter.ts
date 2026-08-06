import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { retry, circuitBreaker, handleAll, ExponentialBackoff } from 'cockatiel';
import { lastValueFrom } from 'rxjs';
import { traceStorage } from '../common/trace/trace.middleware';

@Injectable()
export class PaymentAdapter {
  private readonly breaker;
  private readonly retryPolicy;

  constructor(
    private readonly httpService: HttpService,
    private readonly config: ConfigService,
  ) {
    this.breaker = circuitBreaker(handleAll, {
      halfOpenAfter: 30 * 1000,
      breaker: 0.5,
    });
    this.retryPolicy = retry(handleAll, {
      maxAttempts: 3,
      backoff: new ExponentialBackoff(),
    });
  }

  async charge(
    orderId: string,
    userId: string,
    amount: number,
  ): Promise<{ transactionId: string }> {
    const store = traceStorage.getStore();
    const traceId = store?.traceId ?? 'unknown';
    const url = `${this.config.get<string>('PAYMENT_SERVICE_URL')}/charge`;

    const policy = this.retryPolicy;
    return policy.execute(async () => {
      const response = await lastValueFrom(
        this.httpService.post(
          url,
          { userId, amount },
          {
            headers: {
              'x-request-id': traceId,
              'Idempotency-Key': orderId,
            },
            timeout: 5000,
          },
        ),
      );
      return response.data;
    });
  }

  async refund(transactionId: string): Promise<void> {
    const url = `${this.config.get<string>('PAYMENT_SERVICE_URL')}/refund`;
    await lastValueFrom(
      this.httpService.post(url, { transactionId }),
    );
  }
}