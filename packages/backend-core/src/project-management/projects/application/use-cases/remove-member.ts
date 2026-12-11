import type { Clock } from '../../../../platform/application/clock.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import type { ProjectRepository } from '../ports/out/project-repository.js';
import { loadProject } from './load-project.js';

/** Their tasks are unassigned later by a worker policy from the public MemberRemoved event (#8). */
export class RemoveMember {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly projects: ProjectRepository,
    private readonly clock: Clock,
  ) {}

  execute(command: { actorId: string; projectId: string; userId: string }): Promise<void> {
    return this.unitOfWork.run(async () => {
      const project = await loadProject(this.projects, command.projectId);
      project.removeMember(command.actorId, command.userId, this.clock.now());
      await this.projects.save(project);
    });
  }
}
