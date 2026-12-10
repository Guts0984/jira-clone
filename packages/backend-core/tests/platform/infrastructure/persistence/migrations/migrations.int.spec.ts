import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { inject } from 'vitest';
import type { DataSource } from 'typeorm';
import { createDataSource } from '../../../../../src/platform/infrastructure/persistence/data-source.js';
import { MIGRATIONS } from '../../../../../src/platform/infrastructure/persistence/migrations/index.js';

const FRESH_DATABASE = 'migrations_roundtrip';

describe('migrations', () => {
  let admin: DataSource;
  let fresh: DataSource;

  const tables = async (): Promise<string[]> => {
    const rows: { tablename: string }[] = await fresh.query(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`,
    );
    return rows.map((row) => row.tablename);
  };

  beforeAll(async () => {
    admin = createDataSource({ url: inject('databaseUrl'), poolSize: 1, applicationName: 'tests' });
    await admin.initialize();
    await admin.query(`DROP DATABASE IF EXISTS ${FRESH_DATABASE}`);
    await admin.query(`CREATE DATABASE ${FRESH_DATABASE}`);

    const url = new URL(inject('databaseUrl'));
    url.pathname = `/${FRESH_DATABASE}`;
    fresh = createDataSource({ url: url.toString(), poolSize: 1, applicationName: 'tests' });
    await fresh.initialize();
  });

  afterAll(async () => {
    await fresh.destroy();
    await admin.query(`DROP DATABASE IF EXISTS ${FRESH_DATABASE}`);
    await admin.destroy();
  });

  it('go up, all the way down, and up again on a fresh database', async () => {
    const applied = await fresh.runMigrations();
    expect(applied).toHaveLength(MIGRATIONS.length);
    const schemaAfterFirstUp = await tables();
    expect(schemaAfterFirstUp).toEqual(
      expect.arrayContaining(['activity_logs', 'outbox_messages']),
    );

    for (let i = 0; i < MIGRATIONS.length; i += 1) {
      await fresh.undoLastMigration();
    }
    expect(await tables()).toEqual(['migrations']);

    await fresh.runMigrations();
    expect(await tables()).toEqual(schemaAfterFirstUp);
  });
});
