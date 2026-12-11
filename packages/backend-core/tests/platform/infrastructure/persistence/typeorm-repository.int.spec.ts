import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { openTestDatabase, type TestDatabase } from '../../../../test-setup/test-database.js';
import { AggregateRoot } from '../../../../src/platform/domain/aggregate-root.js';
import { DomainEvent } from '../../../../src/platform/domain/domain-event.js';
import { TypeOrmRepository } from '../../../../src/platform/infrastructure/persistence/typeorm-repository.js';
import type { TypeOrmUnitOfWork } from '../../../../src/platform/infrastructure/persistence/typeorm-unit-of-work.js';

const PROJECT_ID = randomUUID();
const ACTOR_ID = randomUUID();

class CounterRenamed extends DomainEvent {
  readonly name = 'CounterRenamed';
  readonly entityType = 'Counter';

  constructor(aggregateId: string, from: string, to: string, projectId?: string) {
    super(
      {
        aggregateId,
        actorId: ACTOR_ID,
        ...(projectId === undefined ? {} : { projectId }),
        occurredAt: new Date(),
      },
      { from, to },
    );
  }
}

class CounterArchived extends DomainEvent {
  readonly name = 'CounterArchived';
  readonly entityType = 'Counter';
  override readonly isPublic = true;

  constructor(aggregateId: string) {
    super({ aggregateId, actorId: null, projectId: PROJECT_ID, occurredAt: new Date() });
  }
}

class Counter extends AggregateRoot {
  constructor(
    id: string,
    version: number,
    public label: string,
  ) {
    super(id, version);
  }

  rename(to: string, options: { projectId?: string; eventAggregateId?: string } = {}): void {
    this.recordEvent(
      new CounterRenamed(options.eventAggregateId ?? this.id, this.label, to, options.projectId),
    );
    this.label = to;
  }

  archive(): void {
    this.recordEvent(new CounterArchived(this.id));
  }
}

class CounterRepository extends TypeOrmRepository {
  constructor(unitOfWork: TypeOrmUnitOfWork) {
    super(unitOfWork);
  }

  async save(counter: Counter, expectedVersion: number): Promise<void> {
    await this.saveAggregate(counter, async (manager) => {
      const [, updated] = await manager.query<[unknown, number]>(
        `UPDATE test_counters SET label = $1, version = version + 1 WHERE id = $2 AND version = $3`,
        [counter.label, counter.id, expectedVersion],
      );
      if (updated === 0) {
        throw new Error('version conflict');
      }
    });
    counter.markSaved();
  }
}

describe('TypeOrmRepository.saveAggregate', () => {
  let db: TestDatabase;
  let repository: CounterRepository;
  let counter: Counter;

  const labelInDatabase = async (): Promise<string | undefined> => {
    const [row] = await db.dataSource.query<{ label: string }[]>(
      `SELECT label FROM test_counters WHERE id = $1`,
      [counter.id],
    );
    return row?.label;
  };
  const activity = () =>
    db.dataSource.query<{ action: string; actor_id: string | null; metadata: unknown }[]>(
      `SELECT action, actor_id, metadata FROM activity_logs`,
    );
  const outbox = () =>
    db.dataSource.query<{ type: string; payload: Record<string, unknown> }[]>(
      `SELECT type, payload FROM outbox_messages`,
    );

  beforeAll(async () => {
    db = await openTestDatabase();
    repository = new CounterRepository(db.unitOfWork);
    await db.dataSource.query(
      `CREATE TABLE IF NOT EXISTS test_counters (id uuid PRIMARY KEY, label text NOT NULL, version int NOT NULL)`,
    );
  });

  beforeEach(async () => {
    await db.truncateAll();
    counter = new Counter(randomUUID(), 1, 'old');
    await db.dataSource.query(`INSERT INTO test_counters VALUES ($1, 'old', 1)`, [counter.id]);
    await db.dataSource.query(
      `INSERT INTO users (id, email, display_name, password_hash, version) VALUES ($1, 'actor@example.com', 'Actor', 'hash', 1)`,
      [ACTOR_ID],
    );
    await db.dataSource.query(
      `INSERT INTO projects (id, name, version) VALUES ($1, 'Test project', 1)`,
      [PROJECT_ID],
    );
  });

  afterAll(async () => {
    await db.close();
  });

  it('writes the change and one activity row per event in one transaction', async () => {
    counter.rename('new', { projectId: PROJECT_ID });

    await db.unitOfWork.run(() => repository.save(counter, 1));

    expect(await labelInDatabase()).toBe('new');
    expect(counter.version).toBe(2);
    expect(await activity()).toEqual([
      { action: 'CounterRenamed', actor_id: ACTOR_ID, metadata: { from: 'old', to: 'new' } },
    ]);
    expect(await outbox()).toEqual([]);
  });

  it('also writes a public event to the outbox', async () => {
    counter.archive();

    await db.unitOfWork.run(() => repository.save(counter, 1));

    expect(await activity()).toEqual([{ action: 'CounterArchived', actor_id: null, metadata: {} }]);
    expect(await outbox()).toEqual([
      {
        type: 'CounterArchived',
        payload: { aggregateId: counter.id, projectId: PROJECT_ID, actorId: null },
      },
    ]);
  });

  it('rolls the change back when writing its event fails', async () => {
    counter.rename('new', { projectId: PROJECT_ID, eventAggregateId: 'not-a-uuid' });

    await expect(db.unitOfWork.run(() => repository.save(counter, 1))).rejects.toThrow(/uuid/);

    expect(await labelInDatabase()).toBe('old');
    expect(await activity()).toEqual([]);
  });

  it('keeps activity append-only', async () => {
    counter.rename('new', { projectId: PROJECT_ID });
    await db.unitOfWork.run(() => repository.save(counter, 1));

    await expect(db.dataSource.query(`UPDATE activity_logs SET action = 'Forged'`)).rejects.toThrow(
      /append-only: UPDATE/,
    );
    await expect(db.dataSource.query(`DELETE FROM activity_logs`)).rejects.toThrow(
      /append-only: DELETE/,
    );
    expect(await activity()).toHaveLength(1);
  });
});
