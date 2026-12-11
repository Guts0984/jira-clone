import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';
import type { Access, ProjectAccess } from '../application/ports/out/project-access.js';
import type { Role } from '../../projects/application/index.js';

/** `FOR SHARE OF m` locks only the membership row: a concurrent removal (DELETE) waits for us (#35). */
export class TypeOrmProjectAccess implements ProjectAccess {
  constructor(private readonly unitOfWork: TypeOrmUnitOfWork) {}

  async findForShare(projectId: string, userId: string): Promise<Access | null> {
    const [row] = await this.unitOfWork.manager().query<{ role: Role; archived: boolean }[]>(
      `SELECT m.role, (p.archived_at IS NOT NULL) AS archived
       FROM project_members m JOIN projects p ON p.id = m.project_id
       WHERE m.project_id = $1 AND m.user_id = $2
       FOR SHARE OF m`,
      [projectId, userId],
    );
    return row ?? null;
  }

  async isMember(projectId: string, userId: string): Promise<boolean> {
    const rows = await this.unitOfWork
      .manager()
      .query<unknown[]>(
        `SELECT 1 FROM project_members WHERE project_id = $1 AND user_id = $2 FOR SHARE`,
        [projectId, userId],
      );
    return rows.length > 0;
  }
}
