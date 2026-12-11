import {
  type ProjectAction,
  ProjectIsArchived,
  ProjectNotFound,
  ProjectPermissions,
  RoleNotAllowed,
} from '../../../projects/application/index.js';
import type { Access, ProjectAccess } from '../ports/out/project-access.js';

export async function authorize(
  access: ProjectAccess,
  projectId: string,
  actorId: string,
  action: ProjectAction,
): Promise<Access> {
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
  return found;
}
