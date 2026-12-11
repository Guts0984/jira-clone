import { randomUUID } from 'node:crypto';
import type { Clock } from '../../../../platform/application/clock.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import { Project } from '../../domain/project.js';
import { ProjectDescription } from '../../domain/project-description.js';
import { ProjectName } from '../../domain/project-name.js';
import type { ProjectQueries, ProjectView } from '../ports/out/project-queries.js';
import type { ProjectRepository } from '../ports/out/project-repository.js';

export type CreateProjectCommand = { actorId: string; name: string; description?: string };

export class CreateProject {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly projects: ProjectRepository,
    private readonly queries: ProjectQueries,
    private readonly clock: Clock,
  ) {}

  execute(command: CreateProjectCommand): Promise<ProjectView> {
    const name = ProjectName.from(command.name);
    const description = ProjectDescription.from(command.description ?? '');
    return this.unitOfWork.run(async () => {
      const project = Project.create({
        id: randomUUID(),
        name,
        description,
        ownerId: command.actorId,
        now: this.clock.now(),
      });
      await this.projects.add(project);
      return (await this.queries.findForUser(project.id, command.actorId))!;
    });
  }
}
