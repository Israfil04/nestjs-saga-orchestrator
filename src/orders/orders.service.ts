import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SagaOrchestrator } from '../saga/saga-orchestrator.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly sagaOrchestrator: SagaOrchestrator,
  ) {}

  async create(dto: CreateOrderDto, idempotencyKey?: string) {
    const result = await this.prisma.$transaction(
      async (tx) => {
        if (idempotencyKey) {
          const existing = await tx.order.findUnique({
            where: { idempotencyKey },
          });
          if (existing) {
            return {
              orderId: existing.id,
              status: existing.status,
              isNew: false,
            };
          }
        }
        const order = await tx.order.create({
          data: {
            userId: dto.userId,
            amount: dto.amount,
            idempotencyKey: idempotencyKey ?? null,
            status: 'PENDING',
          },
        });
        return { orderId: order.id, status: order.status, isNew: true };
      },
      { isolationLevel: 'Serializable' },
    );

    if (result.isNew) {
      this.sagaOrchestrator
        .execute(result.orderId)
        .catch((err) =>
          this.logger.error(`Saga launch error: ${err.message}`, err.stack),
        );
    }

    return { orderId: result.orderId, status: result.status };
  }
}
