export declare class SagaExecutionTracker {
    private activePromises;
    track(promise: Promise<void>): void;
    waitForAll(): Promise<void>;
}
