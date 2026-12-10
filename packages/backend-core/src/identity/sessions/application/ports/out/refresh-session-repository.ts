import type { RefreshSession, SessionEndReason } from '../../../domain/refresh-session.js';

export interface RefreshSessionRepository {
  add(session: RefreshSession): Promise<void>;
  findByRefreshHash(refreshHash: string): Promise<RefreshSession | null>;
  /** Saves endedAt/endReason/replacedById; throws VersionConflict when someone saved it first. */
  save(session: RefreshSession): Promise<void>;
  /** Ends every active session of the User at once (#47: refresh reuse). */
  endAllOfUser(userId: string, reason: SessionEndReason, now: Date): Promise<void>;
}

export const REFRESH_SESSION_REPOSITORY = Symbol('REFRESH_SESSION_REPOSITORY');
