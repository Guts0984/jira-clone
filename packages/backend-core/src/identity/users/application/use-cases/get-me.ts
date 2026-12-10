import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import { toCurrentUser, type CurrentUser } from '../current-user.js';
import type { UserRepository } from '../ports/out/user-repository.js';

export class GetMe {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly users: UserRepository,
  ) {}

  async execute(userId: string): Promise<CurrentUser> {
    const user = await this.unitOfWork.run(() => this.users.findById(userId));
    if (user === null) {
      throw new Error(`User ${userId} of a valid access token does not exist`);
    }
    return toCurrentUser(user);
  }
}
