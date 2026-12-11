import type { GrantableRole, Member } from '@/entities/member/model/member';
import type { Project } from '@/entities/project/model/project';

/** UI hints only (the API decides): which roles the caller may give (#24). */
export function grantableRoles(project: Project): GrantableRole[] {
  if (project.archived) {
    return [];
  }
  if (project.myRole === 'OWNER') {
    return ['ADMIN', 'MEMBER', 'VIEWER'];
  }
  return project.myRole === 'ADMIN' ? ['MEMBER', 'VIEWER'] : [];
}

/** The Owner is never changed or removed; an Admin can't touch another Admin. */
export function canManageMember(project: Project, member: Member): boolean {
  if (grantableRoles(project).length === 0 || member.role === 'OWNER') {
    return false;
  }
  return !(project.myRole === 'ADMIN' && member.role === 'ADMIN');
}
