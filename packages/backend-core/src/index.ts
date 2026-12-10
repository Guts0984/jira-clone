export { DomainError, type DomainErrorKind } from './platform/domain/domain-error.js';
export { DomainEvent, type DomainEventProps } from './platform/domain/domain-event.js';
export { AggregateRoot } from './platform/domain/aggregate-root.js';
export { ValueObject } from './platform/domain/value-object.js';
export { UNIT_OF_WORK, type UnitOfWork } from './platform/application/unit-of-work.js';
export {
  createDataSource,
  type DatabaseOptions,
} from './platform/infrastructure/persistence/data-source.js';
export { TypeOrmUnitOfWork } from './platform/infrastructure/persistence/typeorm-unit-of-work.js';
export { TypeOrmRepository } from './platform/infrastructure/persistence/typeorm-repository.js';
