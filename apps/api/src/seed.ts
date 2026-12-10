import { createDataSource, TypeOrmUnitOfWork } from '@app/backend-core';
import type { EntityManager } from 'typeorm';
import { loadDatabaseEnv } from './config/env.js';

export type Seeder = {
  name: string;
  run: (manager: EntityManager) => Promise<void>;
};

const SEEDERS: Seeder[] = [];

const env = loadDatabaseEnv();
const dataSource = createDataSource({
  url: env.DATABASE_URL,
  poolSize: 1,
  applicationName: 'seed',
});

await dataSource.initialize();
try {
  const unitOfWork = new TypeOrmUnitOfWork(dataSource);
  for (const seeder of SEEDERS) {
    await unitOfWork.run(() => seeder.run(unitOfWork.manager()));
    console.log(JSON.stringify({ msg: 'seeded', seeder: seeder.name }));
  }
  console.log(JSON.stringify({ msg: 'seed finished', seeders: SEEDERS.length }));
} finally {
  await dataSource.destroy();
}
