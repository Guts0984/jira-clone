import {
  type ProjectAction,
  ProjectIsArchived,
  ProjectNotFound,
  ProjectPermissions,
  RoleNotAllowed,
} from '../../../projects/application/index.js';
import type { ProjectAccess } from '../ports/out/project-access.js';

/** api.md §2.1 order: not a member → 404, archived → 409, role → 403. Reading never fails on archived. */
export async function authorize(
  access: ProjectAccess,
  projectId: string,
  actorId: string,
  action: ProjectAction,
): Promise<void> {
  const found = await access.findForShare(projectId, actorId);
  if (found === null) {
    throw new ProjectNotFound();
  }
  if (found.archived && action !== 'view') {
    throw new ProjectIsArchived();
  }
  if (!ProjectPermissions.can(found.role, action)) {
    throw new RoleNotAllowed();
  }
}
