import type { OutboxMessage, OutboxStore } from './outbox-store.js';
import type { UnitOfWork } from './unit-of-work.js';

export type MessageHandler = (payload: Record<string, unknown>) => Promise<void>;

export class NoMessageHandler extends Error {
  constructor(type: string) {
    super(`no handler for message type ${type}`);
  }
}

export class ProcessMessage {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly outbox: OutboxStore,
    private readonly handlers: Readonly<Record<string, MessageHandler>>,
  ) {}

  async execute(message: OutboxMessage): Promise<void> {
    const handler = this.handlers[message.type];
    if (handler === undefined) {
      throw new NoMessageHandler(message.type);
    }
    await handler(message.payload);
    await this.unitOfWork.run(() => this.outbox.markProcessed(message.id));
  }
}
