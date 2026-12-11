import type { Clock } from '../../../../platform/application/clock.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import type { Role } from '../../domain/role.js';
import type { MemberView, ProjectQueries } from '../ports/out/project-queries.js';
import type { ProjectRepository } from '../ports/out/project-repository.js';
import { loadProject } from './load-project.js';

export type ChangeMemberRoleCommand = {
  actorId: string;
  projectId: string;
  userId: string;
  role: Role;
};

export class ChangeMemberRole {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly projects: ProjectRepository,
    private readonly queries: ProjectQueries,
    private readonly clock: Clock,
  ) {}

  execute(command: ChangeMemberRoleCommand): Promise<MemberView> {
    return this.unitOfWork.run(async () => {
      const project = await loadProject(this.projects, command.projectId);
      project.changeMemberRole(command.actorId, command.userId, command.role, this.clock.now());
      await this.projects.save(project);
      return (await this.queries.findMember(project.id, command.userId))!;
    });
  }
}
