import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { PaymentAdapter } from './payment.adapter';
import { PaymentStep } from './payment.step';

@Module({
  imports: [HttpModule],
  providers: [PaymentAdapter, PaymentStep],
  exports: [PaymentStep],
})
export class PaymentModule {}