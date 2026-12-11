import type { RefreshSession, SessionEndReason } from '../../../domain/refresh-session.js';

export interface RefreshSessionRepository {
  add(session: RefreshSession): Promise<void>;
  findByRefreshHash(refreshHash: string): Promise<RefreshSession | null>;
  save(session: RefreshSession): Promise<void>;
  endAllOfUser(userId: string, reason: SessionEndReason, now: Date): Promise<void>;
}

export const REFRESH_SESSION_REPOSITORY = Symbol('REFRESH_SESSION_REPOSITORY');
