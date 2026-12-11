import type { LoggerService } from '@nestjs/common';
import { RELAY_BATCH_SIZE, type RelayOutbox } from '@app/backend-core';

const POLL_MS = 1_000;
const MAX_BACKOFF_MS = 30_000;

export class OutboxPoller {
  private stopped = false;
  private failures = 0;
  private timer: NodeJS.Timeout | undefined;
  private running: Promise<void> = Promise.resolve();

  constructor(
    private readonly relay: RelayOutbox,
    private readonly logger: LoggerService,
  ) {}

  start(): void {
    this.schedule(0);
  }

  async stop(): Promise<void> {
    this.stopped = true;
    clearTimeout(this.timer);
    await this.running;
  }

  private schedule(delayMs: number): void {
    if (this.stopped) return;
    this.timer = setTimeout(() => {
      this.running = this.tick();
    }, delayMs);
  }

  private async tick(): Promise<void> {
    let delay = POLL_MS;
    try {
      const sent = await this.relay.execute();
      this.failures = 0;
      if (sent === RELAY_BATCH_SIZE) delay = 0;
    } catch (error) {
      this.failures += 1;
      delay = Math.min(POLL_MS * 2 ** this.failures, MAX_BACKOFF_MS);
      this.logger.warn?.(
        { err: error, retryInMs: delay },
        'outbox relay failed, rows stay pending',
      );
    }
    this.schedule(delay);
  }
}
