import { AssigneeNotMember } from './errors.js';

/** Read-only view of project membership; implemented in infrastructure. */
export interface ProjectMembershipReader {
  isMember(projectId: string, userId: string): Promise<boolean>;
}

/** Domain service: an assignee must be a member of the task's project, any role (#28). */
export class AssigneeEligibility {
  constructor(private readonly membership: ProjectMembershipReader) {}

  async assertEligible(projectId: string, userId: string): Promise<void> {
    if (!(await this.membership.isMember(projectId, userId))) {
      throw new AssigneeNotMember();
    }
  }
}
