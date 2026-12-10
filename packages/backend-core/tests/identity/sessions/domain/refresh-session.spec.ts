import { describe, expect, it } from 'vitest';
import { RefreshSession } from '../../../../src/identity/sessions/domain/refresh-session.js';

const now = new Date('2026-12-10T10:00:00Z');
const start = () =>
  RefreshSession.start({
    id: 'session-1',
    userId: 'user-1',
    refreshHash: 'hash',
    expiresAt: new Date('2026-12-17T10:00:00Z'),
  });

describe('RefreshSession', () => {
  it('ends when it is rotated, and using it again counts as reuse', () => {
    const session = start();
    expect(session.isActive(now)).toBe(true);

    session.rotate('session-2', now);

    expect(session.isActive(now)).toBe(false);
    expect(session.replacedById).toBe('session-2');
    expect(session.isReused()).toBe(true);
  });

  it('is not active after it expires, and logout is not reuse', () => {
    const session = start();
    expect(session.isActive(new Date('2026-12-17T10:00:00Z'))).toBe(false);

    session.end('LOGGED_OUT', now);
    expect(session.isReused()).toBe(false);
  });
});
