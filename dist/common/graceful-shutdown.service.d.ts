import { SagaExecutionTracker } from '../saga/saga-execution-tracker.service';
export declare class GracefulShutdownService {
    private readonly tracker;
    private readonly logger;
    private isShuttingDown;
    constructor(tracker: SagaExecutionTracker);
    get shuttingDown(): boolean;
    shutdown(): Promise<void>;
}
