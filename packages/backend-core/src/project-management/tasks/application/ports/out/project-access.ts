import type { ProjectMembershipReader } from '../../../domain/assignee-eligibility.js';
import type { Role } from '../../../../projects/application/index.js';

export type Access = { role: Role; archived: boolean };

/** Reads membership with FOR SHARE, so a concurrent member removal waits for this transaction (#35). */
export interface ProjectAccess extends ProjectMembershipReader {
  findForShare(projectId: string, userId: string): Promise<Access | null>;
}

export const PROJECT_ACCESS = Symbol('PROJECT_ACCESS');
