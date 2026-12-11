import type { Page, PageRequest } from '../../../../platform/application/page.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import { ProjectNotFound } from '../../domain/errors.js';
import type { MemberView, ProjectQueries } from '../ports/out/project-queries.js';

export class ListMembers {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly queries: ProjectQueries,
  ) {}

  execute(query: PageRequest & { actorId: string; projectId: string }): Promise<Page<MemberView>> {
    const { actorId, projectId, page, limit } = query;
    return this.unitOfWork.run(async () => {
      if ((await this.queries.findRoleForShare(projectId, actorId)) === null) {
        throw new ProjectNotFound();
      }
      return this.queries.listMembers(projectId, { page, limit });
    });
  }
}
