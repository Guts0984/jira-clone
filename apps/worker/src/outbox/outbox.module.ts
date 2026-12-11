import {
  type BeforeApplicationShutdown,
  Inject,
  Logger,
  Module,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';
import { DATA_SOURCE, REDIS_PRODUCER } from '../constants.js';
import { OutboxRelay } from './outbox-relay.js';
import { QUEUES, type QueueName } from './queues.js';

const OUTBOX_QUEUES = Symbol('OUTBOX_QUEUES');

@Module({
  providers: [
    {
      provide: OUTBOX_QUEUES,
      inject: [REDIS_PRODUCER],
      useFactory: (connection: Redis) =>
        new Map<QueueName, Queue>(QUEUES.map((name) => [name, new Queue(name, { connection })])),
    },
    {
      provide: OutboxRelay,
      inject: [DATA_SOURCE, OUTBOX_QUEUES],
      useFactory: (
        dataSource: ConstructorParameters<typeof OutboxRelay>[0],
        queues: Map<QueueName, Queue>,
      ) => new OutboxRelay(dataSource, queues, new Logger('OutboxRelay')),
    },
  ],
})
export class OutboxModule implements OnApplicationBootstrap, BeforeApplicationShutdown {
  private readonly logger = new Logger('Shutdown');

  constructor(
    private readonly relay: OutboxRelay,
    @Inject(OUTBOX_QUEUES) private readonly queues: Map<QueueName, Queue>,
  ) {}

  onApplicationBootstrap(): void {
    this.relay.start();
  }

  async beforeApplicationShutdown(): Promise<void> {
    await this.relay.stop();
    await Promise.all([...this.queues.values()].map((queue) => queue.close()));
    this.logger.log('outbox relay stopped');
  }
}
