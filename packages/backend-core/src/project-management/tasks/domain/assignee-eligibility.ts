import { AssigneeNotMember } from './errors.js';

export interface ProjectMembershipReader {
  isMember(projectId: string, userId: string): Promise<boolean>;
}

export class AssigneeEligibility {
  constructor(private readonly membership: ProjectMembershipReader) {}

  async assertEligible(projectId: string, userId: string): Promise<void> {
    if (!(await this.membership.isMember(projectId, userId))) {
      throw new AssigneeNotMember();
    }
  }
}
