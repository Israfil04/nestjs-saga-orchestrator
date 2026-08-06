// src/saga/saga-orchestrator.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SagaStep } from './step.interface';
import { PaymentStep } from '../payment/payment.step';
import { StockStep } from '../stock/stock.step';
import { DeliveryStep } from '../delivery/delivery.step';
import { SagaExecutionTracker } from './saga-execution-tracker.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class SagaOrchestrator {
  private readonly logger = new Logger(SagaOrchestrator.name);
  private readonly instanceId = uuidv4();
  private steps: SagaStep[];

  constructor(
    private readonly prisma: PrismaService,
    private readonly tracker: SagaExecutionTracker,
    paymentStep: PaymentStep,
    stockStep: StockStep,
    deliveryStep: DeliveryStep,
  ) {
    this.steps = [paymentStep, stockStep, deliveryStep];
  }

  async execute(orderId: string): Promise<void> {
    const promise = this._execute(orderId);
    this.tracker.track(promise);
    return promise;
  }

  private async _execute(orderId: string): Promise<void> {
    const lockAcquired = await this.acquireLock(orderId);
    if (!lockAcquired) {
      this.logger.warn(
        `Order ${orderId} is already being processed by another instance`,
      );
      return;
    }

    try {
      const order = await this.prisma.order.findUnique({
        where: { id: orderId },
      });
      if (!order) throw new Error(`Order ${orderId} not found`);

      if (['SUCCESS', 'FAILED'].includes(order.status)) {
        if (order.status === 'FAILED') {
          await this.compensateRemaining(orderId);
        }
        return;
      }

      const executedStates = await this.prisma.sagaStepState.findMany({
        where: { orderId, status: 'EXECUTED' },
      });
      const executedStepNames = new Set(executedStates.map((s) => s.stepName));

      let lastCompletedStepIndex = -1;
      for (let i = 0; i < this.steps.length; i++) {
        if (executedStepNames.has(this.steps[i].name)) {
          lastCompletedStepIndex = i;
        } else {
          break;
        }
      }

      for (let i = lastCompletedStepIndex + 1; i < this.steps.length; i++) {
        const step = this.steps[i];

        const alreadyExecuted = await this.prisma.sagaStepState.findUnique({
          where: { orderId_stepName: { orderId, stepName: step.name } },
        });
        if (alreadyExecuted) continue;

        const externalId = await step.execute(order);

        await this.prisma.$transaction(async (tx) => {
          const updated = await tx.order.updateMany({
            where: { id: orderId, version: order.version },
            data: { status: step.successStatus, version: { increment: 1 } },
          });
          if (updated.count === 0) {
            throw new Error(`Order ${orderId} was modified concurrently`);
          }
          await tx.sagaStepState.create({
            data: {
              orderId,
              stepName: step.name,
              status: 'EXECUTED',
              metadata: externalId ? { externalId } : undefined,
            },
          });
          await tx.outbox.create({
            data: {
              eventType: `${step.name}Completed`,
              payload: { orderId, externalId },
            },
          });
        });
        order.version++;
      }

      await this.prisma.$transaction(async (tx) => {
        await tx.order.updateMany({
          where: { id: orderId, version: order.version },
          data: { status: 'SUCCESS', version: { increment: 1 } },
        });
        await tx.outbox.create({
          data: { eventType: 'OrderSucceeded', payload: { orderId } },
        });
      });
    } catch (error) {
      this.logger.error(
        `Saga failed for order ${orderId}: ${error.message}`,
        error.stack,
      );
      await this.compensateRemaining(orderId);
      await this.prisma.order.updateMany({
        where: { id: orderId, status: { notIn: ['FAILED', 'SUCCESS'] } },
        data: { status: 'FAILED', errorMessage: error.message },
      });
    } finally {
      await this.releaseLock(orderId);
    }
  }

  private async compensateRemaining(orderId: string) {
    const executedSteps = await this.prisma.sagaStepState.findMany({
      where: { orderId, status: 'EXECUTED' },
      orderBy: { timestamp: 'desc' },
    });

    for (const state of executedSteps) {
      const step = this.steps.find((s) => s.name === state.stepName);
      if (!step) continue;
      try {
        const externalId = (
          state.metadata as { externalId?: string } | null | undefined
        )?.externalId;
        await step.compensate(orderId, externalId);
        await this.prisma.$transaction(async (tx) => {
          await tx.sagaStepState.update({
            where: { id: state.id },
            data: { status: 'COMPENSATED' },
          });
          await tx.outbox.create({
            data: {
              eventType: `${step.name}Compensated`,
              payload: { orderId, externalId },
            },
          });
        });
      } catch (compError) {
        this.logger.error(
          `Compensation failed for step ${step.name} on order ${orderId}: ${compError.message}`,
        );
      }
    }
  }

  private async acquireLock(orderId: string): Promise<boolean> {
    const result = await this.prisma.order.updateMany({
      where: {
        id: orderId,
        OR: [
          { lockedAt: null },
          { lockedAt: { lt: new Date(Date.now() - 60_000) } },
        ],
      },
      data: {
        lockedAt: new Date(),
        lockedBy: this.instanceId,
      },
    });
    return result.count > 0;
  }

  private async releaseLock(orderId: string) {
    await this.prisma.order.updateMany({
      where: { id: orderId, lockedBy: this.instanceId },
      data: { lockedAt: null, lockedBy: null },
    });
  }
}
