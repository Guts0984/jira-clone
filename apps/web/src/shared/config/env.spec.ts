import { describe, expect, it } from 'vitest';
import { loadServerEnv } from './env';

describe('loadServerEnv (web)', () => {
  it('accepts an http URL', () => {
    expect(loadServerEnv({ API_INTERNAL_URL: 'http://backend:3000/api/v1' })).toEqual({
      API_INTERNAL_URL: 'http://backend:3000/api/v1',
    });
  });

  it('fails when API_INTERNAL_URL is missing', () => {
    expect(() => loadServerEnv({})).toThrow(/API_INTERNAL_URL/);
  });
});
