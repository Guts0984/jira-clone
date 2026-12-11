import type { Page, PageRequest } from '../../../../../platform/application/page.js';
import type { Role } from '../../../domain/role.js';

export type ProjectView = {
  id: string;
  name: string;
  description: string;
  archived: boolean;
  archivedAt: Date | null;
  myRole: Role;
  version: number;
  createdAt: Date;
  updatedAt: Date;
};

export type MemberView = {
  userId: string;
  displayName: string;
  email: string;
  role: Role;
  joinedAt: Date;
};

/** Read side: straight to the tables, no aggregate loading. */
export interface ProjectQueries {
  listForUser(userId: string, page: PageRequest, archived?: boolean): Promise<Page<ProjectView>>;
  findForUser(projectId: string, userId: string): Promise<ProjectView | null>;
  /** The caller's role, with a FOR SHARE lock so a concurrent removal waits (#35). */
  findRoleForShare(projectId: string, userId: string): Promise<Role | null>;
  listMembers(projectId: string, page: PageRequest): Promise<Page<MemberView>>;
  findMember(projectId: string, userId: string): Promise<MemberView | null>;
}

export const PROJECT_QUERIES = Symbol('PROJECT_QUERIES');
