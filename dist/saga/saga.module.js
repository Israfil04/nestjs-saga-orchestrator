"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SagaModule = void 0;
const common_1 = require("@nestjs/common");
const saga_orchestrator_service_1 = require("./saga-orchestrator.service");
const saga_execution_tracker_service_1 = require("./saga-execution-tracker.service");
const saga_recovery_service_1 = require("./saga-recovery.service");
const payment_module_1 = require("../payment/payment.module");
const stock_module_1 = require("../stock/stock.module");
const delivery_module_1 = require("../delivery/delivery.module");
const outbox_module_1 = require("../outbox/outbox.module");
let SagaModule = class SagaModule {
};
exports.SagaModule = SagaModule;
exports.SagaModule = SagaModule = __decorate([
    (0, common_1.Module)({
        imports: [payment_module_1.PaymentModule, stock_module_1.StockModule, delivery_module_1.DeliveryModule, outbox_module_1.OutboxModule],
        providers: [saga_orchestrator_service_1.SagaOrchestrator, saga_execution_tracker_service_1.SagaExecutionTracker, saga_recovery_service_1.SagaRecoveryService],
        exports: [saga_orchestrator_service_1.SagaOrchestrator, saga_execution_tracker_service_1.SagaExecutionTracker],
    })
], SagaModule);
//# sourceMappingURL=saga.module.js.map