import {
  type BeforeApplicationShutdown,
  Inject,
  Logger,
  Module,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import {
  BullMqMessageBus,
  RelayOutbox,
  TypeOrmOutboxStore,
  type TypeOrmUnitOfWork,
  UNIT_OF_WORK,
} from '@app/backend-core';
import type { Redis } from 'ioredis';
import { REDIS_PRODUCER } from '../constants.js';
import { OutboxPoller } from './outbox-poller.js';

@Module({
  providers: [
    {
      provide: BullMqMessageBus,
      inject: [REDIS_PRODUCER],
      useFactory: (connection: Redis) =>
        new BullMqMessageBus(connection, () => connection.status === 'ready'),
    },
    {
      provide: OutboxPoller,
      inject: [UNIT_OF_WORK, BullMqMessageBus],
      useFactory: (unitOfWork: TypeOrmUnitOfWork, bus: BullMqMessageBus) =>
        new OutboxPoller(
          new RelayOutbox(unitOfWork, new TypeOrmOutboxStore(unitOfWork), bus),
          new Logger('OutboxRelay'),
        ),
    },
  ],
})
export class OutboxModule implements OnApplicationBootstrap, BeforeApplicationShutdown {
  private readonly logger = new Logger('Shutdown');

  constructor(
    private readonly poller: OutboxPoller,
    @Inject(BullMqMessageBus) private readonly bus: BullMqMessageBus,
  ) {}

  onApplicationBootstrap(): void {
    this.poller.start();
  }

  async beforeApplicationShutdown(): Promise<void> {
    await this.poller.stop();
    await this.bus.close();
    this.logger.log('outbox relay stopped');
  }
}
