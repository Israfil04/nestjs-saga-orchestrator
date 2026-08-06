import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { retry, handleAll, ExponentialBackoff } from 'cockatiel';
import { lastValueFrom } from 'rxjs';
import { traceStorage } from '../common/trace/trace.middleware';

@Injectable()
export class StockAdapter {
  private readonly retryPolicy;

  constructor(
    private readonly httpService: HttpService,
    private readonly config: ConfigService,
  ) {
    this.retryPolicy = retry(handleAll, {
      maxAttempts: 3,
      backoff: new ExponentialBackoff(),
    });
  }

  async reserve(
    orderId: string,
    items: { productId: string; quantity: number }[],
  ): Promise<{ reservationId: string }> {
    const store = traceStorage.getStore();
    const traceId = store?.traceId ?? 'unknown';
    const url = `${this.config.get<string>('STOCK_SERVICE_URL')}/reserve`;

    return this.retryPolicy.execute(async () => {
      const response = await lastValueFrom(
        this.httpService.post(
          url,
          { orderId, items },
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

  async release(reservationId: string): Promise<void> {
    const url = `${this.config.get<string>('STOCK_SERVICE_URL')}/release`;
    await lastValueFrom(
      this.httpService.post(url, { reservationId }),
    );
  }
}