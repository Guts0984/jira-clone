import type { DataSource } from 'typeorm';
import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';
import type { LoginThrottle } from '../application/ports/out/login-throttle.js';
import { LoginLock } from '../domain/login-lock.js';

/**
 * Failures are written straight to the DataSource (autocommit): a failed login throws, and the
 * count must survive that. `reset` runs inside the login's unit of work (#67).
 */
export class TypeOrmLoginThrottle implements LoginThrottle {
  constructor(
    private readonly dataSource: DataSource,
    private readonly unitOfWork: TypeOrmUnitOfWork,
  ) {}

  async isLocked(email: string, now: Date): Promise<boolean> {
    const [row] = await this.dataSource.query<{ locked_until: Date | null }[]>(
      `SELECT locked_until FROM login_throttle WHERE email = $1`,
      [email],
    );
    return row?.locked_until != null && row.locked_until > now;
  }

  async recordFailure(email: string, now: Date): Promise<void> {
    await this.dataSource.query(
      `INSERT INTO login_throttle AS t (email, failed_count) VALUES ($1, 1)
       ON CONFLICT (email) DO UPDATE SET
         failed_count = CASE WHEN t.failed_count + 1 >= $2 THEN 0 ELSE t.failed_count + 1 END,
         locked_until = CASE WHEN t.failed_count + 1 >= $2 THEN $3 ELSE t.locked_until END,
         updated_at = now()`,
      [email, LoginLock.maxFailures, new Date(now.getTime() + LoginLock.durationMs)],
    );
  }

  async reset(email: string): Promise<void> {
    await this.unitOfWork.manager().query(`DELETE FROM login_throttle WHERE email = $1`, [email]);
  }
}
