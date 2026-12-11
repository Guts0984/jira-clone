import type { Page, PageRequest } from '../../../platform/application/page.js';
import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';
import type {
  MemberView,
  ProjectQueries,
  ProjectView,
} from '../application/ports/out/project-queries.js';
import type { Role } from '../domain/role.js';

type ProjectViewRow = {
  id: string;
  name: string;
  description: string;
  archived_at: Date | null;
  my_role: Role;
  version: number;
  created_at: Date;
  updated_at: Date;
};
type MemberViewRow = {
  user_id: string;
  display_name: string;
  email: string;
  role: Role;
  joined_at: Date;
};

const PROJECT_VIEW = `
  SELECT p.id, p.name, p.description, p.archived_at, m.role AS my_role, p.version, p.created_at, p.updated_at
  FROM projects p JOIN project_members m ON m.project_id = p.id AND m.user_id = $1`;

const MEMBER_VIEW = `
  SELECT m.user_id, u.display_name, u.email, m.role, m.joined_at
  FROM project_members m JOIN users u ON u.id = m.user_id
  WHERE m.project_id = $1`;

const toProject = (row: ProjectViewRow): ProjectView => ({
  id: row.id,
  name: row.name,
  description: row.description,
  archived: row.archived_at !== null,
  archivedAt: row.archived_at,
  myRole: row.my_role,
  version: row.version,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toMember = (row: MemberViewRow): MemberView => ({
  userId: row.user_id,
  displayName: row.display_name,
  email: row.email,
  role: row.role,
  joinedAt: row.joined_at,
});

export class TypeOrmProjectQueries implements ProjectQueries {
  constructor(private readonly unitOfWork: TypeOrmUnitOfWork) {}

  async listForUser(
    userId: string,
    { page, limit }: PageRequest,
    archived?: boolean,
  ): Promise<Page<ProjectView>> {
    const filter = `WHERE ($2::boolean IS NULL OR (p.archived_at IS NOT NULL) = $2)`;
    const params = [userId, archived ?? null];
    const rows = await this.manager().query<ProjectViewRow[]>(
      `${PROJECT_VIEW} ${filter} ORDER BY p.created_at DESC, p.id DESC LIMIT $3 OFFSET $4`,
      [...params, limit, (page - 1) * limit],
    );
    const [count] = await this.manager().query<{ total: number }[]>(
      `SELECT count(*)::int AS total FROM (${PROJECT_VIEW} ${filter}) AS mine`,
      params,
    );
    return { items: rows.map(toProject), total: count?.total ?? 0, page, limit };
  }

  async findForUser(projectId: string, userId: string): Promise<ProjectView | null> {
    const [row] = await this.manager().query<ProjectViewRow[]>(`${PROJECT_VIEW} WHERE p.id = $2`, [
      userId,
      projectId,
    ]);
    return row === undefined ? null : toProject(row);
  }

  async findRoleForShare(projectId: string, userId: string): Promise<Role | null> {
    const [row] = await this.manager().query<{ role: Role }[]>(
      `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2 FOR SHARE`,
      [projectId, userId],
    );
    return row?.role ?? null;
  }

  async listMembers(projectId: string, { page, limit }: PageRequest): Promise<Page<MemberView>> {
    const rows = await this.manager().query<MemberViewRow[]>(
      `${MEMBER_VIEW}
       ORDER BY CASE m.role WHEN 'OWNER' THEN 0 WHEN 'ADMIN' THEN 1 WHEN 'MEMBER' THEN 2 ELSE 3 END,
                u.display_name, m.user_id
       LIMIT $2 OFFSET $3`,
      [projectId, limit, (page - 1) * limit],
    );
    const [count] = await this.manager().query<{ total: number }[]>(
      `SELECT count(*)::int AS total FROM project_members WHERE project_id = $1`,
      [projectId],
    );
    return { items: rows.map(toMember), total: count?.total ?? 0, page, limit };
  }

  async findMember(projectId: string, userId: string): Promise<MemberView | null> {
    const [row] = await this.manager().query<MemberViewRow[]>(`${MEMBER_VIEW} AND m.user_id = $2`, [
      projectId,
      userId,
    ]);
    return row === undefined ? null : toMember(row);
  }

  private manager() {
    return this.unitOfWork.manager();
  }
}
