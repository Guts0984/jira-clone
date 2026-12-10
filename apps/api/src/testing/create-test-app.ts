import 'reflect-metadata';
import { Writable } from 'node:stream';
import type { Type } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Logger } from 'nestjs-pino';
import { AppModule } from '../app.module.js';
import { ENV } from '../config/config.module.js';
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
    beforeInit?: (app: NestExpressApplication) => void;
  } = {},
): Promise<TestApp> {
  const env: Env = {
    NODE_ENV: 'test',
    PORT: 0,
    DATABASE_URL: 'postgres://app:test@localhost:5432/app',
    LOG_LEVEL: 'info',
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
