import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.js';

const valid = {
  DATABASE_URL: 'postgres://app:secret@postgres:5432/app',
  REDIS_URL: 'redis://redis:6379',
};

describe('loadEnv (worker)', () => {
  it('accepts valid values and applies defaults', () => {
    expect(loadEnv(valid)).toEqual({
      ...valid,
      NODE_ENV: 'development',
      LOG_LEVEL: 'info',
      DB_POOL_SIZE: 5,
      UPLOADS_DIR: '/app/uploads',
    });
  });

  it('fails when REDIS_URL is missing', () => {
    expect(() => loadEnv({ DATABASE_URL: valid.DATABASE_URL })).toThrow(/REDIS_URL/);
  });

  it('fails when REDIS_URL is not a redis URL', () => {
    expect(() => loadEnv({ ...valid, REDIS_URL: 'http://redis:6379' })).toThrow(/REDIS_URL/);
  });
});
