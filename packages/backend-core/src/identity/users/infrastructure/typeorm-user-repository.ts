import { TypeOrmRepository } from '../../../platform/infrastructure/persistence/typeorm-repository.js';
import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';
import { isUniqueViolation } from '../../../platform/infrastructure/persistence/postgres-errors.js';
import type { UserRepository } from '../application/ports/out/user-repository.js';
import { DisplayName } from '../domain/display-name.js';
import { Email } from '../domain/email.js';
import { EmailTaken } from '../domain/errors.js';
import { User } from '../domain/user.js';

type UserRow = {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  version: number;
};

const COLUMNS = 'id, email, display_name, password_hash, version';

function toUser(row: UserRow): User {
  return User.restore(
    {
      id: row.id,
      email: Email.from(row.email),
      displayName: DisplayName.from(row.display_name),
      passwordHash: row.password_hash,
    },
    row.version,
  );
}

export class TypeOrmUserRepository extends TypeOrmRepository implements UserRepository {
  constructor(unitOfWork: TypeOrmUnitOfWork) {
    super(unitOfWork);
  }

  async add(user: User): Promise<void> {
    await this.saveAggregate(user, async (manager) => {
      try {
        await manager.query(`INSERT INTO users (${COLUMNS}) VALUES ($1, $2, $3, $4, $5)`, [
          user.id,
          user.email.value,
          user.displayName.value,
          user.passwordHash,
          user.version,
        ]);
      } catch (error) {
        if (isUniqueViolation(error, 'users_email_key')) {
          throw new EmailTaken();
        }
        throw error;
      }
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.findOne('id', id);
  }

  async findByEmail(email: Email): Promise<User | null> {
    return this.findOne('email', email.value);
  }

  private async findOne(column: 'id' | 'email', value: string): Promise<User | null> {
    const [row] = await this.manager().query<UserRow[]>(
      `SELECT ${COLUMNS} FROM users WHERE ${column} = $1`,
      [value],
    );
    return row === undefined ? null : toUser(row);
  }
}
