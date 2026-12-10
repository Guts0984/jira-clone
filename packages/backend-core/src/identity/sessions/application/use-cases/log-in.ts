import { randomUUID } from 'node:crypto';
import type { Clock } from '../../../../platform/application/clock.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import {
  Email,
  toCurrentUser,
  type CurrentUser,
  type PasswordHasher,
  type UserRepository,
} from '../../../users/application/index.js';
import { InvalidCredentials, LoginTemporarilyLocked } from '../../domain/errors.js';
import type { LoginThrottle } from '../ports/out/login-throttle.js';
import type { IssuedSession, SessionStarter } from '../session-starter.js';

export type LogInCommand = { email: string; password: string };

export class LogIn {
  private dummyHash: Promise<string> | undefined;

  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly throttle: LoginThrottle,
    private readonly sessionStarter: SessionStarter,
    private readonly clock: Clock,
  ) {}

  async execute(command: LogInCommand): Promise<{ user: CurrentUser; session: IssuedSession }> {
    const email = Email.from(command.email);
    const now = this.clock.now();
    if (await this.throttle.isLocked(email.value, now)) {
      throw new LoginTemporarilyLocked();
    }

    const user = await this.unitOfWork.run(() => this.users.findByEmail(email));
    // An unknown email still costs one hash check, so timing doesn't reveal which emails exist.
    const passwordHash = user?.passwordHash ?? (await this.hashForUnknownEmail());
    const passwordMatches = await this.hasher.verify(passwordHash, command.password);
    if (user === null || !passwordMatches) {
      await this.throttle.recordFailure(email.value, now);
      throw new InvalidCredentials();
    }

    return this.unitOfWork.run(async () => {
      await this.throttle.reset(email.value);
      const session = await this.sessionStarter.start(user.id);
      return { user: toCurrentUser(user), session };
    });
  }

  private hashForUnknownEmail(): Promise<string> {
    this.dummyHash ??= this.hasher.hash(randomUUID());
    return this.dummyHash;
  }
}
