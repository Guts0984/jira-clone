import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LoginLock } from '../../../../src/identity/sessions/domain/login-lock.js';
import { TypeOrmLoginThrottle } from '../../../../src/identity/sessions/infrastructure/typeorm-login-throttle.js';
import { openTestDatabase, type TestDatabase } from '../../../../test-setup/test-database.js';

describe('TypeOrmLoginThrottle', () => {
  let db: TestDatabase;
  let throttle: TypeOrmLoginThrottle;

  beforeAll(async () => {
    db = await openTestDatabase();
    await db.truncateAll();
    throttle = new TypeOrmLoginThrottle(db.dataSource, db.unitOfWork);
  });

  afterAll(async () => {
    await db.close();
  });

  it('locks an email for a minute after 5 failed logins in a row', async () => {
    const email = 'nobody@example.com';
    const now = new Date('2026-12-10T10:00:00Z');

    for (let failure = 1; failure < LoginLock.maxFailures; failure += 1) {
      await throttle.recordFailure(email, now);
    }
    expect(await throttle.isLocked(email, now)).toBe(false);

    await throttle.recordFailure(email, now);
    expect(await throttle.isLocked(email, now)).toBe(true);
    expect(await throttle.isLocked(email, new Date(now.getTime() + LoginLock.durationMs))).toBe(
      false,
    );
  });
});
