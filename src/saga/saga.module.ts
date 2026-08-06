// src/saga/saga.module.ts
import { Module } from '@nestjs/common';
import { SagaOrchestrator } from './saga-orchestrator.service';
import { SagaExecutionTracker } from './saga-execution-tracker.service';
import { SagaRecoveryService } from './saga-recovery.service';
import { PaymentModule } from '../payment/payment.module';
import { StockModule } from '../stock/stock.module';
import { DeliveryModule } from '../delivery/delivery.module';
import { OutboxModule } from '../outbox/outbox.module';

@Module({
  imports: [PaymentModule, StockModule, DeliveryModule, OutboxModule],
  providers: [SagaOrchestrator, SagaExecutionTracker, SagaRecoveryService],
  exports: [SagaOrchestrator, SagaExecutionTracker],
})
export class SagaModule {}