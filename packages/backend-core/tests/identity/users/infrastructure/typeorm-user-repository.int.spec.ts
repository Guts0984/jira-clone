import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DisplayName } from '../../../../src/identity/users/domain/display-name.js';
import { Email } from '../../../../src/identity/users/domain/email.js';
import { EmailTaken } from '../../../../src/identity/users/domain/errors.js';
import { User } from '../../../../src/identity/users/domain/user.js';
import { TypeOrmUserRepository } from '../../../../src/identity/users/infrastructure/typeorm-user-repository.js';
import { openTestDatabase, type TestDatabase } from '../../../../test-setup/test-database.js';

describe('TypeOrmUserRepository', () => {
  let db: TestDatabase;
  let users: TypeOrmUserRepository;

  beforeAll(async () => {
    db = await openTestDatabase();
    await db.truncateAll();
    users = new TypeOrmUserRepository(db.unitOfWork);
  });

  afterAll(async () => {
    await db.close();
  });

  it('lets only one of two registrations with the same email win', async () => {
    const register = (rawEmail: string) =>
      db.unitOfWork.run(() =>
        users.add(
          User.register({
            id: randomUUID(),
            email: Email.from(rawEmail),
            displayName: DisplayName.from('Ann'),
            passwordHash: 'hash',
          }),
        ),
      );

    const results = await Promise.allSettled([
      register('ann@example.com'),
      register(' Ann@Example.com '),
    ]);

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((result) => result.status === 'rejected');
    expect(rejected?.reason).toBeInstanceOf(EmailTaken);

    const found = await db.unitOfWork.run(() => users.findByEmail(Email.from('ANN@example.com')));
    expect(found?.displayName.value).toBe('Ann');
  });
});
