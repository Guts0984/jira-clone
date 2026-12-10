import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';
import { createDataSource } from '../src/platform/infrastructure/persistence/data-source.js';

declare module 'vitest' {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

export const POSTGRES_IMAGE = 'postgres:19.0';

let container: StartedPostgreSqlContainer | undefined;

export async function setup(project: TestProject): Promise<void> {
  container = await new PostgreSqlContainer(POSTGRES_IMAGE).withDatabase('app_test').start();
  const databaseUrl = container.getConnectionUri();

  const dataSource = createDataSource({ url: databaseUrl, poolSize: 2, applicationName: 'tests' });
  await dataSource.initialize();
  await dataSource.runMigrations();
  await dataSource.destroy();

  project.provide('databaseUrl', databaseUrl);
}

export async function teardown(): Promise<void> {
  await container?.stop();
}
