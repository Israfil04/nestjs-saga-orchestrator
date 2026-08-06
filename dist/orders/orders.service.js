"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var OrdersService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrdersService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const saga_orchestrator_service_1 = require("../saga/saga-orchestrator.service");
let OrdersService = OrdersService_1 = class OrdersService {
    constructor(prisma, sagaOrchestrator) {
        this.prisma = prisma;
        this.sagaOrchestrator = sagaOrchestrator;
        this.logger = new common_1.Logger(OrdersService_1.name);
    }
    async create(dto, idempotencyKey) {
        const result = await this.prisma.$transaction(async (tx) => {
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
        }, { isolationLevel: 'Serializable' });
        if (result.isNew) {
            this.sagaOrchestrator
                .execute(result.orderId)
                .catch((err) => this.logger.error(`Saga launch error: ${err.message}`, err.stack));
        }
        return { orderId: result.orderId, status: result.status };
    }
};
exports.OrdersService = OrdersService;
exports.OrdersService = OrdersService = OrdersService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        saga_orchestrator_service_1.SagaOrchestrator])
], OrdersService);
//# sourceMappingURL=orders.service.js.map