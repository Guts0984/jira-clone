import type { MessageBus } from './message-bus.js';
import type { OutboxStore } from './outbox-store.js';
import type { UnitOfWork } from './unit-of-work.js';

export const RELAY_BATCH_SIZE = 50;

export class MessageBusUnavailable extends Error {
  constructor() {
    super('The message bus is not reachable');
  }
}

export class RelayOutbox {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly outbox: OutboxStore,
    private readonly bus: MessageBus,
  ) {}

  async execute(): Promise<number> {
    if (!this.bus.isReady()) {
      throw new MessageBusUnavailable();
    }
    return this.unitOfWork.run(async () => {
      const messages = await this.outbox.lockPending(RELAY_BATCH_SIZE);
      for (const message of messages) {
        if (!this.bus.canRoute(message.type)) {
          await this.outbox.markUnroutable(message.id);
          continue;
        }
        await this.bus.publish(message);
        await this.outbox.markPublished(message.id);
      }
      return messages.length;
    });
  }
}
