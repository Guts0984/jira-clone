import type { ProjectMembershipReader } from '../../../domain/assignee-eligibility.js';
import type { Role } from '../../../../projects/application/index.js';

export type Access = { role: Role; archived: boolean };

export interface ProjectAccess extends ProjectMembershipReader {
  findForShare(projectId: string, userId: string): Promise<Access | null>;
}

export const PROJECT_ACCESS = Symbol('PROJECT_ACCESS');
