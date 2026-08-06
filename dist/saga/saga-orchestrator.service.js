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
var SagaOrchestrator_1;
var _a, _b;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SagaOrchestrator = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const payment_step_1 = require("../payment/payment.step");
const stock_step_1 = require("../stock/stock.step");
const delivery_step_1 = require("../delivery/delivery.step");
const saga_execution_tracker_service_1 = require("./saga-execution-tracker.service");
const uuid_1 = require("uuid");
let SagaOrchestrator = SagaOrchestrator_1 = class SagaOrchestrator {
    constructor(prisma, tracker, paymentStep, stockStep, deliveryStep) {
        this.prisma = prisma;
        this.tracker = tracker;
        this.logger = new common_1.Logger(SagaOrchestrator_1.name);
        this.instanceId = (0, uuid_1.v4)();
        this.steps = [paymentStep, stockStep, deliveryStep];
    }
    async execute(orderId) {
        const promise = this._execute(orderId);
        this.tracker.track(promise);
        return promise;
    }
    async _execute(orderId) {
        const lockAcquired = await this.acquireLock(orderId);
        if (!lockAcquired) {
            this.logger.warn(`Order ${orderId} is already being processed by another instance`);
            return;
        }
        try {
            const order = await this.prisma.order.findUnique({
                where: { id: orderId },
            });
            if (!order)
                throw new Error(`Order ${orderId} not found`);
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
                }
                else {
                    break;
                }
            }
            for (let i = lastCompletedStepIndex + 1; i < this.steps.length; i++) {
                const step = this.steps[i];
                const alreadyExecuted = await this.prisma.sagaStepState.findUnique({
                    where: { orderId_stepName: { orderId, stepName: step.name } },
                });
                if (alreadyExecuted)
                    continue;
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
        }
        catch (error) {
            this.logger.error(`Saga failed for order ${orderId}: ${error.message}`, error.stack);
            await this.compensateRemaining(orderId);
            await this.prisma.order.updateMany({
                where: { id: orderId, status: { notIn: ['FAILED', 'SUCCESS'] } },
                data: { status: 'FAILED', errorMessage: error.message },
            });
        }
        finally {
            await this.releaseLock(orderId);
        }
    }
    async compensateRemaining(orderId) {
        const executedSteps = await this.prisma.sagaStepState.findMany({
            where: { orderId, status: 'EXECUTED' },
            orderBy: { timestamp: 'desc' },
        });
        for (const state of executedSteps) {
            const step = this.steps.find((s) => s.name === state.stepName);
            if (!step)
                continue;
            try {
                const externalId = state.metadata?.externalId;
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
            }
            catch (compError) {
                this.logger.error(`Compensation failed for step ${step.name} on order ${orderId}: ${compError.message}`);
            }
        }
    }
    async acquireLock(orderId) {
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
    async releaseLock(orderId) {
        await this.prisma.order.updateMany({
            where: { id: orderId, lockedBy: this.instanceId },
            data: { lockedAt: null, lockedBy: null },
        });
    }
};
exports.SagaOrchestrator = SagaOrchestrator;
exports.SagaOrchestrator = SagaOrchestrator = SagaOrchestrator_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        saga_execution_tracker_service_1.SagaExecutionTracker,
        payment_step_1.PaymentStep, typeof (_a = typeof stock_step_1.StockStep !== "undefined" && stock_step_1.StockStep) === "function" ? _a : Object, typeof (_b = typeof delivery_step_1.DeliveryStep !== "undefined" && delivery_step_1.DeliveryStep) === "function" ? _b : Object])
], SagaOrchestrator);
//# sourceMappingURL=saga-orchestrator.service.js.map