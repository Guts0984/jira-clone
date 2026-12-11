import type { components } from '@app/contracts';

export type Project = components['schemas']['ProjectDto'];
export type ProjectRole = Project['myRole'];

export const ROLE_LABELS: Record<ProjectRole, string> = {
  OWNER: 'Owner',
  ADMIN: 'Admin',
  MEMBER: 'Member',
  VIEWER: 'Viewer',
};

export const canChangeDetails = (project: Project) =>
  !project.archived && (project.myRole === 'OWNER' || project.myRole === 'ADMIN');

export const canArchive = (project: Project) => !project.archived && project.myRole === 'OWNER';

export const canImport = (project: Project) =>
  !project.archived && (project.myRole === 'OWNER' || project.myRole === 'ADMIN');

export const canWorkOnTasks = (project: Project) =>
  !project.archived && project.myRole !== 'VIEWER';
