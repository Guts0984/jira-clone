import type { DataSource } from 'typeorm';
import { inject } from 'vitest';
import { createDataSource } from '../src/platform/infrastructure/persistence/data-source.js';
import { TypeOrmUnitOfWork } from '../src/platform/infrastructure/persistence/typeorm-unit-of-work.js';

export type TestDatabase = {
  dataSource: DataSource;
  unitOfWork: TypeOrmUnitOfWork;
  truncateAll: () => Promise<void>;
  close: () => Promise<void>;
};

export async function openTestDatabase(): Promise<TestDatabase> {
  const dataSource = createDataSource({
    url: inject('databaseUrl'),
    poolSize: 4,
    applicationName: 'tests',
  });
  await dataSource.initialize();

  return {
    dataSource,
    unitOfWork: new TypeOrmUnitOfWork(dataSource),
    truncateAll: async () => {
      const rows: { tablename: string }[] = await dataSource.query(
        `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'migrations'`,
      );
      if (rows.length > 0) {
        const tables = rows.map((row) => `"${row.tablename}"`).join(', ');
        await dataSource.query(`TRUNCATE ${tables} RESTART IDENTITY CASCADE`);
      }
    },
    close: () => dataSource.destroy(),
  };
}
