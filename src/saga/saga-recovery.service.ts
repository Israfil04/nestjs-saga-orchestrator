// src/saga/saga-recovery.service.ts
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SagaOrchestrator } from './saga-orchestrator.service';

@Injectable()
export class SagaRecoveryService implements OnModuleInit {
  private readonly logger = new Logger(SagaRecoveryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly orchestrator: SagaOrchestrator,
  ) {}

  async onModuleInit() {
    await this.recoverPendingSagas();
  }

  private async recoverPendingSagas() {
    const pendingOrders = await this.prisma.order.findMany({
      where: {
        status: { notIn: ['SUCCESS', 'FAILED', 'CANCELED'] },
        OR: [
          { lockedAt: null },
          { lockedAt: { lt: new Date(Date.now() - 60_000) } },
        ],
      },
    });

    for (const order of pendingOrders) {
      this.logger.log(`Recovering saga for order ${order.id}`);
      this.orchestrator.execute(order.id).catch((err) =>
        this.logger.error(`Recovery failed for order ${order.id}: ${err.message}`),
      );
    }
  }
}