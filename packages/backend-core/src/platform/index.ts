export { DomainError, type DomainErrorKind } from './domain/domain-error.js';
export { DomainEvent, type DomainEventProps } from './domain/domain-event.js';
export { AggregateRoot } from './domain/aggregate-root.js';
export { ValueObject } from './domain/value-object.js';
export { UNIT_OF_WORK, type UnitOfWork } from './application/unit-of-work.js';
export {
  createDataSource,
  type DatabaseOptions,
} from './infrastructure/persistence/data-source.js';
export { TypeOrmUnitOfWork } from './infrastructure/persistence/typeorm-unit-of-work.js';
export { TypeOrmRepository } from './infrastructure/persistence/typeorm-repository.js';
export { VersionConflict } from './domain/version-conflict.js';
export { CLOCK, type Clock } from './application/clock.js';
export { SystemClock } from './infrastructure/system-clock.js';
export type { Page, PageRequest } from './application/page.js';
export { OUTBOX_STORE, type OutboxMessage, type OutboxStore } from './application/outbox-store.js';
export { MESSAGE_BUS, type MessageBus } from './application/message-bus.js';
export {
  MessageBusUnavailable,
  RELAY_BATCH_SIZE,
  RelayOutbox,
} from './application/relay-outbox.js';
export { TypeOrmOutboxStore } from './infrastructure/persistence/typeorm-outbox-store.js';
export { BullMqMessageBus } from './infrastructure/queue/bullmq-message-bus.js';
export { QUEUES, type QueueName } from './infrastructure/queue/queues.js';
export {
  type MessageHandler,
  NoMessageHandler,
  ProcessMessage,
} from './application/process-message.js';
export { BullMqConsumer } from './infrastructure/queue/bullmq-consumer.js';
export { FILE_STORAGE, type FileStorage } from './application/file-storage.js';
export { FsFileStorage } from './infrastructure/storage/fs-file-storage.js';
