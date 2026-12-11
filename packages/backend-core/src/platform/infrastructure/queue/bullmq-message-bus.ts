import { type ConnectionOptions, Queue } from 'bullmq';
import type { MessageBus } from '../../application/message-bus.js';
import type { OutboxMessage } from '../../application/outbox-store.js';
import { QUEUES, type QueueName, ROUTES } from './queues.js';

export class BullMqMessageBus implements MessageBus {
  private readonly queues: ReadonlyMap<QueueName, Queue>;

  constructor(
    connection: ConnectionOptions,
    private readonly isConnected: () => boolean,
  ) {
    this.queues = new Map(QUEUES.map((name) => [name, new Queue(name, { connection })]));
  }

  isReady(): boolean {
    return this.isConnected();
  }

  canRoute(type: string): boolean {
    return ROUTES[type] !== undefined;
  }

  async publish(message: OutboxMessage): Promise<void> {
    const queue = this.queues.get(ROUTES[message.type]!)!;
    await queue.add(message.type, message.payload, {
      jobId: message.id,
      attempts: 5,
      backoff: { type: 'exponential', delay: 1000 },
      removeOnFail: true,
    });
  }

  async close(): Promise<void> {
    await Promise.all([...this.queues.values()].map((queue) => queue.close()));
  }
}
