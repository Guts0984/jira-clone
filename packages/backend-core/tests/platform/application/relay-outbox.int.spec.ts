import { randomUUID } from 'node:crypto';
import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { afterAll, beforeAll, describe, expect, it, inject } from 'vitest';
import { openTestDatabase, type TestDatabase } from '../../../test-setup/test-database.js';
import { RelayOutbox } from '../../../src/platform/application/relay-outbox.js';
import { TypeOrmOutboxStore } from '../../../src/platform/infrastructure/persistence/typeorm-outbox-store.js';
import { BullMqMessageBus } from '../../../src/platform/infrastructure/queue/bullmq-message-bus.js';

describe('RelayOutbox (real PostgreSQL + Redis, AC11 enqueue part)', () => {
  let db: TestDatabase;
  const connections: Redis[] = [];
  const buses: BullMqMessageBus[] = [];
  let inspect: Queue;

  const relayOn = (redisUrl: string) => {
    const connection = new Redis(redisUrl, { enableOfflineQueue: false, maxRetriesPerRequest: 1 });
    connections.push(connection);
    const bus = new BullMqMessageBus(connection, () => connection.status === 'ready');
    buses.push(bus);
    return {
      relay: new RelayOutbox(db.unitOfWork, new TypeOrmOutboxStore(db.unitOfWork), bus),
      connected: new Promise((resolve) => connection.once('ready', resolve)),
    };
  };
  const outboxRow = async (id: string) =>
    (
      await db.dataSource.query<{ published_at: Date | null; attempts: number }[]>(
        `SELECT published_at, attempts FROM outbox_messages WHERE id = $1`,
        [id],
      )
    )[0];
  const insertRow = (id: string) =>
    db.dataSource.query(
      `INSERT INTO outbox_messages (id, type, payload, occurred_at) VALUES ($1, 'MemberRemoved', $2, now())`,
      [id, { projectId: 'p1', userId: 'u1' }],
    );

  beforeAll(async () => {
    db = await openTestDatabase();
    inspect = new Queue('project-events', { connection: { url: inject('redisUrl') } });
    await inspect.waitUntilReady();
  });

  afterAll(async () => {
    await Promise.all(buses.map((bus) => bus.close()));
    await Promise.all(connections.map((connection) => connection.quit().catch(() => undefined)));
    await inspect.close();
    await db.close();
  });

  it('Redis down → row stays pending; Redis up → exactly one job, row published', async () => {
    const id = randomUUID();
    await insertRow(id);

    await expect(relayOn('redis://127.0.0.1:1').relay.execute()).rejects.toThrow();
    expect(await outboxRow(id)).toEqual({ published_at: null, attempts: 0 });

    const { relay, connected } = relayOn(inject('redisUrl'));
    await connected;
    expect(await relay.execute()).toBe(1);
    expect(await relay.execute()).toBe(0);
    expect((await outboxRow(id))?.published_at).not.toBeNull();

    const job = await inspect.getJob(id);
    expect([job?.name, job?.data]).toEqual(['MemberRemoved', { projectId: 'p1', userId: 'u1' }]);
  });

  it('a re-send of the same row (crash before "mark published") creates no second job', async () => {
    const id = randomUUID();
    await insertRow(id);
    const { relay, connected } = relayOn(inject('redisUrl'));
    await connected;
    const before = await inspect.count();
    await relay.execute();
    await db.dataSource.query(`UPDATE outbox_messages SET published_at = NULL WHERE id = $1`, [id]);
    await relay.execute();
    expect(await inspect.count()).toBe(before + 1);
  });
});
