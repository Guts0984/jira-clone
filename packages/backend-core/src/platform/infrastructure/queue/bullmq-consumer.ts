import { type ConnectionOptions, type Job, Worker } from 'bullmq';
import type { OutboxMessage } from '../../application/outbox-store.js';
import type { QueueName } from './queues.js';

export class BullMqConsumer {
  private readonly worker: Worker;

  constructor(
    queue: QueueName,
    connection: ConnectionOptions,
    process: (message: OutboxMessage) => Promise<void>,
  ) {
    this.worker = new Worker(
      queue,
      (job: Job<Record<string, unknown>>) =>
        process({ id: job.id ?? '', type: job.name, payload: job.data }),
      { connection },
    );
  }

  onFailed(listener: (message: string, error: Error) => void): void {
    this.worker.on('failed', (job, error) => listener(job?.name ?? 'unknown', error));
  }

  onRetriesExhausted(listener: (message: OutboxMessage, error: Error) => void): void {
    this.worker.on('failed', (job, error) => {
      if (job !== undefined && job.attemptsMade >= (job.opts.attempts ?? 1)) {
        listener(
          { id: job.id ?? '', type: job.name, payload: job.data as Record<string, unknown> },
          error,
        );
      }
    });
  }

  async close(): Promise<void> {
    await this.worker.close();
  }
}
