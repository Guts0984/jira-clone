import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import { ProjectNotFound } from '../../domain/errors.js';
import type { ProjectQueries, ProjectView } from '../ports/out/project-queries.js';

export class GetProject {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly queries: ProjectQueries,
  ) {}

  execute(query: { actorId: string; projectId: string }): Promise<ProjectView> {
    return this.unitOfWork.run(async () => {
      const view = await this.queries.findForUser(query.projectId, query.actorId);
      if (view === null) {
        throw new ProjectNotFound();
      }
      return view;
    });
  }
}
