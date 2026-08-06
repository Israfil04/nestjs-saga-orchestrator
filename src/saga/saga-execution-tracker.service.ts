import { Injectable } from '@nestjs/common';

@Injectable()
export class SagaExecutionTracker {
  private activePromises = new Set<Promise<void>>();

  track(promise: Promise<void>) {
    this.activePromises.add(promise);
    promise.finally(() => this.activePromises.delete(promise));
  }

  async waitForAll() {
    if (this.activePromises.size === 0) return;
    await Promise.allSettled([...this.activePromises]);
  }
}
