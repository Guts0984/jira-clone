import { describe, expectTypeOf, it } from 'vitest';
import type { ApiError, paths } from './index.js';

describe('@app/contracts', () => {
  it('exposes the error envelope generated from the API', () => {
    expectTypeOf<ApiError>().toHaveProperty('code').toEqualTypeOf<string>();
    expectTypeOf<ApiError>().toHaveProperty('requestId').toEqualTypeOf<string>();
  });

  it('exposes the health paths', () => {
    expectTypeOf<paths>().toHaveProperty('/api/v1/health/ready');
  });
});
