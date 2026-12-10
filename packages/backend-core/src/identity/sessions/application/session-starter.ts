import { randomUUID } from 'node:crypto';
import type { Clock } from '../../../platform/application/clock.js';
import { RefreshSession } from '../domain/refresh-session.js';
import type { RefreshSessionRepository } from './ports/out/refresh-session-repository.js';
import type { TokenIssuer } from './ports/out/token-issuer.js';

export type IssuedSession = {
  sessionId: string;
  accessToken: string;
  refreshSecret: string;
  refreshExpiresAt: Date;
};

/** Starts a Session; used by register, login and refresh. Call it inside a unit of work. */
export class SessionStarter {
  constructor(
    private readonly sessions: RefreshSessionRepository,
    private readonly tokens: TokenIssuer,
    private readonly clock: Clock,
    private readonly refreshTtlMs: number,
  ) {}

  async start(userId: string): Promise<IssuedSession> {
    const { secret, hash } = this.tokens.newRefreshSecret();
    const session = RefreshSession.start({
      id: randomUUID(),
      userId,
      refreshHash: hash,
      expiresAt: new Date(this.clock.now().getTime() + this.refreshTtlMs),
    });
    await this.sessions.add(session);
    return {
      sessionId: session.id,
      accessToken: await this.tokens.issueAccessToken({ userId, sessionId: session.id }),
      refreshSecret: secret,
      refreshExpiresAt: session.expiresAt,
    };
  }
}
