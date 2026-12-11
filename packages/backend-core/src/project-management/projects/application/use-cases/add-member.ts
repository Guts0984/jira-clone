import type { Clock } from '../../../../platform/application/clock.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import { UserNotFound } from '../../domain/errors.js';
import type { Role } from '../../domain/role.js';
import type { MemberCandidates } from '../ports/out/member-candidates.js';
import type { MemberView, ProjectQueries } from '../ports/out/project-queries.js';
import type { ProjectRepository } from '../ports/out/project-repository.js';
import { loadProject } from './load-project.js';

export type AddMemberCommand = { actorId: string; projectId: string; email: string; role: Role };

export class AddMember {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly projects: ProjectRepository,
    private readonly candidates: MemberCandidates,
    private readonly queries: ProjectQueries,
    private readonly clock: Clock,
  ) {}

  execute(command: AddMemberCommand): Promise<MemberView> {
    return this.unitOfWork.run(async () => {
      const project = await loadProject(this.projects, command.projectId);
      project.authorize(command.actorId, 'manage-members');
      const candidate = await this.candidates.findByEmail(command.email);
      if (candidate === null) {
        throw new UserNotFound();
      }
      project.addMember(command.actorId, candidate.userId, command.role, this.clock.now());
      await this.projects.save(project);
      return (await this.queries.findMember(project.id, candidate.userId))!;
    });
  }
}
