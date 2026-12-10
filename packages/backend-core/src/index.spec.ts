import { describe, expect, it } from 'vitest';
import { BACKEND_CORE_PACKAGE } from './index.js';

describe('@app/backend-core public index', () => {
  it('can be imported', () => {
    expect(BACKEND_CORE_PACKAGE).toBe('@app/backend-core');
  });
});
