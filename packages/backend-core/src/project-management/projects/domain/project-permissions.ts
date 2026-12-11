import type { Role } from './role.js';

export type ProjectAction =
  | 'view'
  | 'work-on-tasks'
  | 'comment-and-attach'
  | 'manage-members'
  | 'change-details'
  | 'archive'
  | 'import'
  | 'delete-any-attachment';

const ALLOWED: Record<ProjectAction, readonly Role[]> = {
  view: ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'],
  'work-on-tasks': ['OWNER', 'ADMIN', 'MEMBER'],
  'comment-and-attach': ['OWNER', 'ADMIN', 'MEMBER'],
  'manage-members': ['OWNER', 'ADMIN'],
  'change-details': ['OWNER', 'ADMIN'],
  archive: ['OWNER'],
  import: ['OWNER', 'ADMIN'],
  'delete-any-attachment': ['OWNER', 'ADMIN'],
};

export const ProjectPermissions = {
  can(role: Role, action: ProjectAction): boolean {
    return ALLOWED[action].includes(role);
  },
};
