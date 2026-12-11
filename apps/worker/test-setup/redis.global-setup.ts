import { RedisContainer, type StartedRedisContainer } from '@testcontainers/redis';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    redisUrl: string;
  }
}

export const REDIS_IMAGE = 'redis:8.12.2';

let container: StartedRedisContainer | undefined;

export async function setup(project: TestProject): Promise<void> {
  container = await new RedisContainer(REDIS_IMAGE).start();
  project.provide('redisUrl', container.getConnectionUrl());
}

export async function teardown(): Promise<void> {
  await container?.stop();
}
