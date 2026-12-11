import type { Page, PageRequest } from '../../../../platform/application/page.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import type { ProjectQueries, ProjectView } from '../ports/out/project-queries.js';

export type ListMyProjectsQuery = PageRequest & { actorId: string; archived?: boolean };

export class ListMyProjects {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly queries: ProjectQueries,
  ) {}

  execute(query: ListMyProjectsQuery): Promise<Page<ProjectView>> {
    const { actorId, archived, page, limit } = query;
    return this.unitOfWork.run(() => this.queries.listForUser(actorId, { page, limit }, archived));
  }
}
