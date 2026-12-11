import { randomUUID } from 'node:crypto';
import { createDataSource } from '@app/backend-core';
import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { afterAll, beforeAll, describe, expect, it, inject } from 'vitest';
import { OutboxRelay } from './outbox-relay.js';
import type { QueueName } from './queues.js';

const silent = { log: () => undefined, error: () => undefined, warn: () => undefined };
const producer = (url: string) =>
  new Redis(url, { enableOfflineQueue: false, maxRetriesPerRequest: 1 });

describe('OutboxRelay (real PostgreSQL + Redis, AC11 enqueue part)', () => {
  const dataSource = createDataSource({
    url: inject('databaseUrl'),
    poolSize: 4,
    applicationName: 'tests',
  });
  const connections: Redis[] = [];
  const queues: Queue[] = [];

  const relayOn = (redisUrl: string) => {
    const connection = producer(redisUrl);
    connections.push(connection);
    const queue = new Queue('project-events', { connection });
    queues.push(queue);
    return {
      relay: new OutboxRelay(
        dataSource,
        new Map<QueueName, Queue>([['project-events', queue]]),
        silent,
      ),
      queue,
    };
  };
  const outboxRow = async (id: string) =>
    (
      (await dataSource.query(`SELECT published_at, attempts FROM outbox_messages WHERE id = $1`, [
        id,
      ])) as {
        published_at: Date | null;
        attempts: number;
      }[]
    )[0];

  beforeAll(async () => {
    await dataSource.initialize();
  });

  afterAll(async () => {
    await Promise.all(queues.map((queue) => queue.close()));
    await Promise.all(connections.map((connection) => connection.quit().catch(() => undefined)));
    await dataSource.destroy();
  });

  it('Redis down → row stays pending; Redis up → exactly one job, row published', async () => {
    const id = randomUUID();
    await dataSource.query(
      `INSERT INTO outbox_messages (id, type, payload, occurred_at) VALUES ($1, 'MemberRemoved', $2, now())`,
      [id, { projectId: 'p1', userId: 'u1' }],
    );

    const down = relayOn('redis://127.0.0.1:1');
    await expect(down.relay.publishBatch()).rejects.toThrow();
    expect(await outboxRow(id)).toEqual({ published_at: null, attempts: 0 });

    const up = relayOn(inject('redisUrl'));
    expect(await up.relay.publishBatch()).toBe(1);
    expect(await up.relay.publishBatch()).toBe(0);
    expect((await outboxRow(id))?.published_at).not.toBeNull();

    const job = await up.queue.getJob(id);
    expect(job?.name).toBe('MemberRemoved');
    expect(job?.data).toEqual({ projectId: 'p1', userId: 'u1' });
    expect(await up.queue.count()).toBe(1);
  });

  it('a re-send of the same row (crash before "mark published") does not create a second job', async () => {
    const id = randomUUID();
    await dataSource.query(
      `INSERT INTO outbox_messages (id, type, payload, occurred_at) VALUES ($1, 'MemberRemoved', '{}', now())`,
      [id],
    );
    const { relay, queue } = relayOn(inject('redisUrl'));
    const before = await queue.count();
    await relay.publishBatch();
    await dataSource.query(`UPDATE outbox_messages SET published_at = NULL WHERE id = $1`, [id]);
    await relay.publishBatch();
    expect(await queue.count()).toBe(before + 1);
  });
});
