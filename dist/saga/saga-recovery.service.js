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
var SagaRecoveryService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SagaRecoveryService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const saga_orchestrator_service_1 = require("./saga-orchestrator.service");
let SagaRecoveryService = SagaRecoveryService_1 = class SagaRecoveryService {
    constructor(prisma, orchestrator) {
        this.prisma = prisma;
        this.orchestrator = orchestrator;
        this.logger = new common_1.Logger(SagaRecoveryService_1.name);
    }
    async onModuleInit() {
        await this.recoverPendingSagas();
    }
    async recoverPendingSagas() {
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
            this.orchestrator.execute(order.id).catch((err) => this.logger.error(`Recovery failed for order ${order.id}: ${err.message}`));
        }
    }
};
exports.SagaRecoveryService = SagaRecoveryService;
exports.SagaRecoveryService = SagaRecoveryService = SagaRecoveryService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        saga_orchestrator_service_1.SagaOrchestrator])
], SagaRecoveryService);
//# sourceMappingURL=saga-recovery.service.js.map