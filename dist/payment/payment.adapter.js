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
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentAdapter = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = require("@nestjs/axios");
const config_1 = require("@nestjs/config");
const cockatiel_1 = require("cockatiel");
const rxjs_1 = require("rxjs");
const trace_middleware_1 = require("../common/trace/trace.middleware");
let PaymentAdapter = class PaymentAdapter {
    constructor(httpService, config) {
        this.httpService = httpService;
        this.config = config;
        this.breaker = (0, cockatiel_1.circuitBreaker)(cockatiel_1.handleAll, {
            halfOpenAfter: 30 * 1000,
            breaker: 0.5,
        });
        this.retryPolicy = (0, cockatiel_1.retry)(cockatiel_1.handleAll, {
            maxAttempts: 3,
            backoff: new cockatiel_1.ExponentialBackoff(),
        });
    }
    async charge(orderId, userId, amount) {
        const store = trace_middleware_1.traceStorage.getStore();
        const traceId = store?.traceId ?? 'unknown';
        const url = `${this.config.get('PAYMENT_SERVICE_URL')}/charge`;
        const policy = this.retryPolicy;
        return policy.execute(async () => {
            const response = await (0, rxjs_1.lastValueFrom)(this.httpService.post(url, { userId, amount }, {
                headers: {
                    'x-request-id': traceId,
                    'Idempotency-Key': orderId,
                },
                timeout: 5000,
            }));
            return response.data;
        });
    }
    async refund(transactionId) {
        const url = `${this.config.get('PAYMENT_SERVICE_URL')}/refund`;
        await (0, rxjs_1.lastValueFrom)(this.httpService.post(url, { transactionId }));
    }
};
exports.PaymentAdapter = PaymentAdapter;
exports.PaymentAdapter = PaymentAdapter = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [axios_1.HttpService,
        config_1.ConfigService])
], PaymentAdapter);
//# sourceMappingURL=payment.adapter.js.map