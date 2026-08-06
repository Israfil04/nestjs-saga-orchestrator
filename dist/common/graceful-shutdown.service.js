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
var GracefulShutdownService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.GracefulShutdownService = void 0;
const common_1 = require("@nestjs/common");
const saga_execution_tracker_service_1 = require("../saga/saga-execution-tracker.service");
let GracefulShutdownService = GracefulShutdownService_1 = class GracefulShutdownService {
    constructor(tracker) {
        this.tracker = tracker;
        this.logger = new common_1.Logger(GracefulShutdownService_1.name);
        this.isShuttingDown = false;
    }
    get shuttingDown() {
        return this.isShuttingDown;
    }
    async shutdown() {
        this.isShuttingDown = true;
        this.logger.log('Graceful shutdown initiated');
        await Promise.race([
            this.tracker.waitForAll(),
            new Promise((resolve) => setTimeout(resolve, 15_000)),
        ]);
        this.logger.log('All sagas completed or timeout reached');
    }
};
exports.GracefulShutdownService = GracefulShutdownService;
exports.GracefulShutdownService = GracefulShutdownService = GracefulShutdownService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [saga_execution_tracker_service_1.SagaExecutionTracker])
], GracefulShutdownService);
//# sourceMappingURL=graceful-shutdown.service.js.map