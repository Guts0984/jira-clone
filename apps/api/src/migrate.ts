import { createDataSource } from '@app/backend-core';
import { loadDatabaseEnv } from './config/env.js';

const env = loadDatabaseEnv();
const dataSource = createDataSource({
  url: env.DATABASE_URL,
  poolSize: 1,
  applicationName: 'migrate',
});

await dataSource.initialize();
try {
  const applied = await dataSource.runMigrations();
  console.log(
    JSON.stringify({
      msg: 'migrations applied',
      migrations: applied.map((migration) => migration.name),
    }),
  );
} finally {
  await dataSource.destroy();
}
