import { describe, expect, it } from 'vitest';
import HomePage from './page';

describe('HomePage', () => {
  it('renders a main landmark', () => {
    expect(HomePage().type).toBe('main');
  });
});
