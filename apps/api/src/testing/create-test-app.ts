import 'reflect-metadata';
import { Writable } from 'node:stream';
import type { Type } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Logger } from 'nestjs-pino';
import type { DataSource } from 'typeorm';
import { AppModule } from '../app.module.js';
import { DATA_SOURCE, ENV } from '../constants.js';
import type { Env } from '../config/env.js';
import { configureApp } from '../configure-app.js';
import { LOG_DESTINATION } from '../logging/logging.module.js';

export type TestApp = {
  app: NestExpressApplication;
  logs: () => Record<string, unknown>[];
};

export async function createTestApp(
  options: {
    env?: Partial<Env>;
    controllers?: Type[];
    databaseUp?: boolean;
    /** A real, initialised DataSource (integration tests); otherwise a fake one. */
    dataSource?: DataSource;
    beforeInit?: (app: NestExpressApplication) => void;
  } = {},
): Promise<TestApp> {
  const env: Env = {
    NODE_ENV: 'test',
    PORT: 0,
    DATABASE_URL: 'postgres://app:test@localhost:5432/app',
    DB_POOL_SIZE: 1,
    LOG_LEVEL: 'info',
    APP_ORIGIN: 'http://localhost:8080',
    JWT_SECRET: 'test-jwt-secret-test-jwt-secret-0123',
    CSRF_SECRET: 'test-csrf-secret-test-csrf-secret-012',
    ACCESS_TOKEN_TTL_SECONDS: 900,
    REFRESH_TOKEN_TTL_SECONDS: 604_800,
    ...options.env,
  };
  const lines: string[] = [];
  const destination = new Writable({
    write(chunk: Buffer, _encoding, done) {
      lines.push(...chunk.toString().split('\n').filter(Boolean));
      done();
    },
  });

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
    controllers: options.controllers ?? [],
  })
    .overrideProvider(ENV)
    .useValue(env)
    .overrideProvider(LOG_DESTINATION)
    .useValue(destination)
    .overrideProvider(DATA_SOURCE)
    .useValue(options.dataSource ?? fakeDataSource(options.databaseUp ?? true))
    .compile();

  const app = moduleRef.createNestApplication<NestExpressApplication>({ bufferLogs: true });
  app.useLogger(app.get(Logger));
  configureApp(app, env);
  options.beforeInit?.(app);
  await app.init();

  return {
    app,
    logs: () => lines.map((line) => JSON.parse(line) as Record<string, unknown>),
  };
}

function fakeDataSource(up: boolean): Pick<DataSource, 'query' | 'isInitialized'> {
  return {
    isInitialized: false,
    query: () => (up ? Promise.resolve([{ '?column?': 1 }]) : Promise.reject(new Error('down'))),
  } as Pick<DataSource, 'query' | 'isInitialized'>;
}
