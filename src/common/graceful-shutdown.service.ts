import { Injectable, Logger } from '@nestjs/common';
import { SagaExecutionTracker } from '../saga/saga-execution-tracker.service';

@Injectable()
export class GracefulShutdownService {
  private readonly logger = new Logger(GracefulShutdownService.name);
  private isShuttingDown = false;

  constructor(private readonly tracker: SagaExecutionTracker) {}

  get shuttingDown(): boolean {
    return this.isShuttingDown;
  }

  async shutdown() {
    this.isShuttingDown = true;
    this.logger.log('Graceful shutdown initiated');
    // Ждём завершения активных саг не более 15 секунд
    await Promise.race([
      this.tracker.waitForAll(),
      new Promise((resolve) => setTimeout(resolve, 15_000)),
    ]);
    this.logger.log('All sagas completed or timeout reached');
  }
}
