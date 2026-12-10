import { DataSource } from 'typeorm';
import { MIGRATIONS } from './migrations/index.js';

export type DatabaseOptions = {
  url: string;
  poolSize: number;
  applicationName: string;
};

export function createDataSource(options: DatabaseOptions): DataSource {
  return new DataSource({
    type: 'postgres',
    url: options.url,
    applicationName: options.applicationName,
    extra: { max: options.poolSize },
    connectTimeoutMS: 5_000,
    synchronize: false,
    migrationsRun: false,
    migrations: MIGRATIONS,
    migrationsTransactionMode: 'each',
    entities: [],
  });
}
