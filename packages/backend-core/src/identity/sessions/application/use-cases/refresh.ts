import type { Clock } from '../../../../platform/application/clock.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import { VersionConflict } from '../../../../platform/domain/version-conflict.js';
import { SessionExpired } from '../../domain/errors.js';
import type { RefreshSessionRepository } from '../ports/out/refresh-session-repository.js';
import type { TokenIssuer } from '../ports/out/token-issuer.js';
import type { IssuedSession, SessionStarter } from '../session-starter.js';

export class Refresh {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly sessions: RefreshSessionRepository,
    private readonly tokens: TokenIssuer,
    private readonly sessionStarter: SessionStarter,
    private readonly clock: Clock,
  ) {}

  /** Ends the old Session and starts a new one (#47). Any failure → SessionExpired. */
  async execute(refreshSecret: string | undefined): Promise<IssuedSession> {
    if (refreshSecret === undefined || refreshSecret === '') {
      throw new SessionExpired();
    }
    const refreshHash = this.tokens.hashRefreshSecret(refreshSecret);
    const now = this.clock.now();

    // Returns null instead of throwing, so ending all sessions on reuse is committed.
    const next = await this.unitOfWork
      .run(async () => {
        const session = await this.sessions.findByRefreshHash(refreshHash);
        if (session === null) {
          return null;
        }
        if (session.isReused()) {
          await this.sessions.endAllOfUser(session.userId, 'REUSE_DETECTED', now);
          return null;
        }
        if (!session.isActive(now)) {
          return null;
        }
        const issued = await this.sessionStarter.start(session.userId);
        session.rotate(issued.sessionId, now);
        await this.sessions.save(session);
        return issued;
      })
      .catch((error: unknown) => {
        if (error instanceof VersionConflict) {
          return null;
        }
        throw error;
      });

    if (next === null) {
      throw new SessionExpired();
    }
    return next;
  }
}
