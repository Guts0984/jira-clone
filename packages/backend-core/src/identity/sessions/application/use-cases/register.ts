import { randomUUID } from 'node:crypto';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import {
  DisplayName,
  Email,
  PasswordPolicy,
  toCurrentUser,
  User,
  type CurrentUser,
  type PasswordHasher,
  type UserRepository,
} from '../../../users/application/index.js';
import type { IssuedSession, SessionStarter } from '../session-starter.js';

export type RegisterCommand = { email: string; password: string; displayName: string };

/** Register logs in (#59): the new User and its first Session are saved in one transaction. */
export class Register {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly sessionStarter: SessionStarter,
  ) {}

  async execute(command: RegisterCommand): Promise<{ user: CurrentUser; session: IssuedSession }> {
    const email = Email.from(command.email);
    const displayName = DisplayName.from(command.displayName);
    PasswordPolicy.check(command.password);
    const passwordHash = await this.hasher.hash(command.password);

    return this.unitOfWork.run(async () => {
      const user = User.register({ id: randomUUID(), email, displayName, passwordHash });
      await this.users.add(user);
      const session = await this.sessionStarter.start(user.id);
      return { user: toCurrentUser(user), session };
    });
  }
}
