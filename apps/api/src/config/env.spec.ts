import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.js';

const valid = {
  DATABASE_URL: 'postgres://app:secret@postgres:5432/app',
  APP_ORIGIN: 'http://localhost:8080',
  JWT_SECRET: 'x'.repeat(32),
  CSRF_SECRET: 'y'.repeat(32),
};

describe('loadEnv (api)', () => {
  it('applies defaults', () => {
    expect(loadEnv(valid)).toEqual({
      ...valid,
      NODE_ENV: 'development',
      PORT: 3000,
      DB_POOL_SIZE: 10,
      LOG_LEVEL: 'info',
      ACCESS_TOKEN_TTL_SECONDS: 900,
      REFRESH_TOKEN_TTL_SECONDS: 604_800,
      UPLOADS_DIR: '/app/uploads',
    });
  });

  it('turns PORT into a number', () => {
    expect(loadEnv({ ...valid, PORT: '8081' }).PORT).toBe(8081);
  });

  it('rejects a pool size of 0', () => {
    expect(() => loadEnv({ ...valid, DB_POOL_SIZE: '0' })).toThrow(/DB_POOL_SIZE/);
  });

  it('rejects an unknown LOG_LEVEL', () => {
    expect(() => loadEnv({ ...valid, LOG_LEVEL: 'verbose' })).toThrow(/LOG_LEVEL/);
  });

  it('fails when DATABASE_URL is missing', () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
  });

  it('fails when DATABASE_URL is not a postgres URL', () => {
    expect(() => loadEnv({ DATABASE_URL: 'mysql://x@db/app' })).toThrow(/DATABASE_URL/);
  });

  it('does not print the password in the error', () => {
    const load = () => loadEnv({ DATABASE_URL: 'mysql://app:secret-value@db/app' });

    expect(load).toThrow(/DATABASE_URL/);
    expect(load).not.toThrow(/secret-value/);
  });
});
