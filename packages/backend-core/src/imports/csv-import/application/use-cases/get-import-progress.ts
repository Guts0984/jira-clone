import {
  ProjectPermissions,
  RoleNotAllowed,
} from '../../../../project-management/projects/application/index.js';
import { authorize } from '../../../../project-management/tasks/application/index.js';
import { ImportNotFound } from '../../domain/errors.js';
import type { ImportProgressView } from '../ports/out/import-queries.js';
import type { ImportDeps } from './import-deps.js';

export type GetImportProgressQuery = {
  actorId: string;
  projectId: string;
  importId: string;
  page: number;
  limit: number;
};

export class GetImportProgress {
  constructor(private readonly deps: ImportDeps) {}

  execute(query: GetImportProgressQuery): Promise<ImportProgressView> {
    const { unitOfWork, access, queries } = this.deps;
    return unitOfWork.run(async () => {
      const found = await authorize(access, query.projectId, query.actorId, 'view');
      if (!ProjectPermissions.can(found.role, 'import')) {
        throw new RoleNotAllowed();
      }
      const progress = await queries.progress(query.projectId, query.importId, {
        page: query.page,
        limit: query.limit,
      });
      if (progress === null) {
        throw new ImportNotFound();
      }
      return progress;
    });
  }
}
