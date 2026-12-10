import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type { AggregateRoot } from '../../domain/aggregate-root.js';
import type { DomainEvent } from '../../domain/domain-event.js';
import type { TypeOrmUnitOfWork } from './typeorm-unit-of-work.js';

export abstract class TypeOrmRepository {
  protected constructor(private readonly unitOfWork: TypeOrmUnitOfWork) {}

  protected manager(): EntityManager {
    return this.unitOfWork.manager();
  }

  protected async saveAggregate(
    aggregate: AggregateRoot,
    write: (manager: EntityManager) => Promise<void>,
  ): Promise<void> {
    const manager = this.manager();
    await write(manager);
    for (const event of aggregate.pullEvents()) {
      await this.appendEvent(manager, event);
    }
  }

  private async appendEvent(manager: EntityManager, event: DomainEvent): Promise<void> {
    if (event.projectId !== undefined) {
      await manager.query(
        `INSERT INTO activity_logs (id, project_id, actor_id, action, entity_type, entity_id, occurred_at, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          randomUUID(),
          event.projectId,
          event.actorId,
          event.name,
          event.entityType,
          event.aggregateId,
          event.occurredAt,
          event.metadata,
        ],
      );
    }
    if (event.isPublic) {
      await manager.query(
        `INSERT INTO outbox_messages (id, type, payload, occurred_at) VALUES ($1, $2, $3, $4)`,
        [
          randomUUID(),
          event.name,
          {
            aggregateId: event.aggregateId,
            projectId: event.projectId ?? null,
            actorId: event.actorId,
            ...event.metadata,
          },
          event.occurredAt,
        ],
      );
    }
  }
}
