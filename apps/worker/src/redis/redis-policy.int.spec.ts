import { Redis } from 'ioredis';
import { afterAll, beforeAll, describe, expect, it, inject } from 'vitest';
import { readMaxmemoryPolicy } from './redis-policy.js';

describe('readMaxmemoryPolicy (real Redis)', () => {
  let redis: Redis;

  beforeAll(() => {
    redis = new Redis(inject('redisUrl'), { maxRetriesPerRequest: null });
  });

  afterAll(async () => {
    await redis.quit();
  });

  it('reads the policy the startup warning is based on', async () => {
    await redis.config('SET', 'maxmemory-policy', 'allkeys-lru');
    expect(await readMaxmemoryPolicy(redis)).toBe('allkeys-lru');
    await redis.config('SET', 'maxmemory-policy', 'noeviction');
    expect(await readMaxmemoryPolicy(redis)).toBe('noeviction');
  });
});
