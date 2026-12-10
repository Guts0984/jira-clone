import type { Clock } from '../../../../platform/application/clock.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import type { RefreshSessionRepository } from '../ports/out/refresh-session-repository.js';
import type { TokenIssuer } from '../ports/out/token-issuer.js';

export class LogOut {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly sessions: RefreshSessionRepository,
    private readonly tokens: TokenIssuer,
    private readonly clock: Clock,
  ) {}

  /** Ends the Session of this refresh secret, if there is one. Never fails for the caller. */
  async execute(refreshSecret: string | undefined): Promise<void> {
    if (refreshSecret === undefined || refreshSecret === '') {
      return;
    }
    const refreshHash = this.tokens.hashRefreshSecret(refreshSecret);
    await this.unitOfWork.run(async () => {
      const session = await this.sessions.findByRefreshHash(refreshHash);
      if (session !== null && session.endedAt === null) {
        session.end('LOGGED_OUT', this.clock.now());
        await this.sessions.save(session);
      }
    });
  }
}
