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
