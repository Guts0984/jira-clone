import type { Clock } from '../../../../platform/application/clock.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import { VersionConflict } from '../../../../platform/domain/version-conflict.js';
import { InvalidProjectInput } from '../../domain/errors.js';
import { ProjectDescription } from '../../domain/project-description.js';
import { ProjectName } from '../../domain/project-name.js';
import type { ProjectQueries, ProjectView } from '../ports/out/project-queries.js';
import type { ProjectRepository } from '../ports/out/project-repository.js';
import { loadProject } from './load-project.js';

export type UpdateProjectCommand = {
  actorId: string;
  projectId: string;
  version: number;
  name?: string;
  description?: string;
  archive?: boolean;
};

/** One endpoint, two commands: change details (Owner, Admin) or archive (Owner), never both at once. */
export class UpdateProject {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly projects: ProjectRepository,
    private readonly queries: ProjectQueries,
    private readonly clock: Clock,
  ) {}

  execute(command: UpdateProjectCommand): Promise<ProjectView> {
    const changesDetails = command.name !== undefined || command.description !== undefined;
    if (command.archive === true && changesDetails) {
      throw new InvalidProjectInput('archived', 'must be sent alone');
    }
    if (command.archive !== true && !changesDetails) {
      throw new InvalidProjectInput('name', 'nothing to change');
    }
    return this.unitOfWork.run(async () => {
      const project = await loadProject(this.projects, command.projectId);
      const now = this.clock.now();
      if (command.archive === true) {
        project.archive(command.actorId, now);
      } else {
        project.changeDetails(
          command.actorId,
          command.name === undefined ? project.name : ProjectName.from(command.name),
          command.description === undefined
            ? project.description
            : ProjectDescription.from(command.description),
          now,
        );
      }
      if (project.version !== command.version) {
        throw new VersionConflict();
      }
      await this.projects.save(project);
      return (await this.queries.findForUser(project.id, command.actorId))!;
    });
  }
}
