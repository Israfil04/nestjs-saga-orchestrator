import { Injectable } from '@nestjs/common';
import { SagaStep, OrderRef } from '../saga/step.interface';
import { PaymentAdapter } from './payment.adapter';

@Injectable()
export class PaymentStep implements SagaStep {
  name = 'Payment';
  successStatus = 'PAYMENT_COMPLETED';

  constructor(private readonly paymentAdapter: PaymentAdapter) {}

  async execute(order: OrderRef): Promise<string | null> {
    const result = await this.paymentAdapter.charge(
      order.id,
      order.userId,
      Number(order.amount),
    );
    return result.transactionId;
  }

  async compensate(orderId: string, externalId?: string): Promise<void> {
    if (externalId) {
      await this.paymentAdapter.refund(externalId);
    }
  }
}