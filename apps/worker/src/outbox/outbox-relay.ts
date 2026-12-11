import type { LoggerService } from '@nestjs/common';
import type { createDataSource } from '@app/backend-core';
import type { Queue } from 'bullmq';
import { type QueueName, ROUTES } from './queues.js';

type DataSource = ReturnType<typeof createDataSource>;
type OutboxRow = { id: string; type: string; payload: Record<string, unknown> };

export const BATCH_SIZE = 50;
const POLL_MS = 1_000;
const MAX_BACKOFF_MS = 30_000;
/** Handed to Redis but not processed after this long → send again (job lost in Redis, #66). */
const RESEND_AFTER = '5 minutes';

/**
 * Polling publisher (Khononov ch. 9): outbox rows → BullMQ jobs. At least once: a crash between `add` and the
 * UPDATE sends the row again; `jobId = outbox id` makes BullMQ ignore the copy while the job still exists.
 * `FOR UPDATE SKIP LOCKED` lets several worker replicas relay without taking the same rows.
 */
export class OutboxRelay {
  private stopped = false;
  private failures = 0;
  private timer: NodeJS.Timeout | undefined;
  private running: Promise<void> = Promise.resolve();

  constructor(
    private readonly dataSource: DataSource,
    private readonly queues: ReadonlyMap<QueueName, Queue>,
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

  /** One transaction: lock a batch, add each to its queue, mark it published. Any error rolls back the marks. */
  publishBatch(): Promise<number> {
    return this.dataSource.transaction(async (manager) => {
      const rows = await manager.query<OutboxRow[]>(
        `SELECT id, type, payload FROM outbox_messages
         WHERE processed_at IS NULL
           AND (published_at IS NULL OR published_at < now() - interval '${RESEND_AFTER}')
         ORDER BY occurred_at, id
         LIMIT $1
         FOR UPDATE SKIP LOCKED`,
        [BATCH_SIZE],
      );
      for (const row of rows) {
        const route = ROUTES[row.type];
        const queue = route === undefined ? undefined : this.queues.get(route);
        if (queue === undefined) {
          await manager.query(
            `UPDATE outbox_messages SET published_at = now(), processed_at = now(), last_error = 'no consumer'
             WHERE id = $1`,
            [row.id],
          );
          continue;
        }
        await queue.add(row.type, row.payload, { jobId: row.id });
        await manager.query(
          `UPDATE outbox_messages SET published_at = now(), attempts = attempts + 1 WHERE id = $1`,
          [row.id],
        );
      }
      return rows.length;
    });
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
      const sent = await this.publishBatch();
      this.failures = 0;
      if (sent === BATCH_SIZE) delay = 0;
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
