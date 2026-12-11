import type { UserDirectory } from '../../../identity/users/application/index.js';
import type { MemberCandidates } from '../application/ports/out/member-candidates.js';

export class IdentityMemberCandidates implements MemberCandidates {
  constructor(private readonly directory: UserDirectory) {}

  async findByEmail(email: string): Promise<{ userId: string } | null> {
    const user = await this.directory.findByEmail(email);
    return user === null ? null : { userId: user.userId };
  }
}
