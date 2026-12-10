import { describe, expect, it } from 'vitest';
import { CONTRACTS_PACKAGE } from './index.js';

describe('@app/contracts public index', () => {
  it('can be imported', () => {
    expect(CONTRACTS_PACKAGE).toBe('@app/contracts');
  });
});
