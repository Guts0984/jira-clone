import { VersionConflict } from '../../../platform/domain/version-conflict.js';
import { TypeOrmRepository } from '../../../platform/infrastructure/persistence/typeorm-repository.js';
import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';
import type { RefreshSessionRepository } from '../application/ports/out/refresh-session-repository.js';
import { RefreshSession, type SessionEndReason } from '../domain/refresh-session.js';

type RefreshSessionRow = {
  id: string;
  user_id: string;
  refresh_hash: string;
  expires_at: Date;
  ended_at: Date | null;
  end_reason: SessionEndReason | null;
  replaced_by_id: string | null;
  version: number;
};

export class TypeOrmRefreshSessionRepository
  extends TypeOrmRepository
  implements RefreshSessionRepository
{
  constructor(unitOfWork: TypeOrmUnitOfWork) {
    super(unitOfWork);
  }

  async add(session: RefreshSession): Promise<void> {
    await this.saveAggregate(session, async (manager) => {
      await manager.query(
        `INSERT INTO refresh_sessions (id, user_id, refresh_hash, expires_at, version)
         VALUES ($1, $2, $3, $4, $5)`,
        [session.id, session.userId, session.refreshHash, session.expiresAt, session.version],
      );
    });
  }

  async findByRefreshHash(refreshHash: string): Promise<RefreshSession | null> {
    const [row] = await this.manager().query<RefreshSessionRow[]>(
      `SELECT id, user_id, refresh_hash, expires_at, ended_at, end_reason, replaced_by_id, version
       FROM refresh_sessions WHERE refresh_hash = $1`,
      [refreshHash],
    );
    if (row === undefined) {
      return null;
    }
    return RefreshSession.restore(
      {
        id: row.id,
        userId: row.user_id,
        refreshHash: row.refresh_hash,
        expiresAt: row.expires_at,
        endedAt: row.ended_at,
        endReason: row.end_reason,
        replacedById: row.replaced_by_id,
      },
      row.version,
    );
  }

  async save(session: RefreshSession): Promise<void> {
    await this.saveAggregate(session, async (manager) => {
      const [, updated] = await manager.query<[unknown, number]>(
        `UPDATE refresh_sessions
         SET ended_at = $1, end_reason = $2, replaced_by_id = $3, version = version + 1, updated_at = now()
         WHERE id = $4 AND version = $5`,
        [session.endedAt, session.endReason, session.replacedById, session.id, session.version],
      );
      if (updated === 0) {
        throw new VersionConflict();
      }
    });
    session.markSaved();
  }

  async endAllOfUser(userId: string, reason: SessionEndReason, now: Date): Promise<void> {
    await this.manager().query(
      `UPDATE refresh_sessions
       SET ended_at = $1, end_reason = $2, version = version + 1, updated_at = now()
       WHERE user_id = $3 AND ended_at IS NULL`,
      [now, reason, userId],
    );
  }
}
