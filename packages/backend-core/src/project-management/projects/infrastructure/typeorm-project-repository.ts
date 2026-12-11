import { VersionConflict } from '../../../platform/domain/version-conflict.js';
import { TypeOrmRepository } from '../../../platform/infrastructure/persistence/typeorm-repository.js';
import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';
import type { ProjectRepository } from '../application/ports/out/project-repository.js';
import { Member } from '../domain/member.js';
import { Project } from '../domain/project.js';
import { ProjectDescription } from '../domain/project-description.js';
import { ProjectName } from '../domain/project-name.js';
import type { Role } from '../domain/role.js';

type ProjectRow = {
  id: string;
  name: string;
  description: string;
  archived_at: Date | null;
  version: number;
};
type MemberRow = { user_id: string; role: Role; joined_at: Date };

export class TypeOrmProjectRepository extends TypeOrmRepository implements ProjectRepository {
  constructor(unitOfWork: TypeOrmUnitOfWork) {
    super(unitOfWork);
  }

  async add(project: Project): Promise<void> {
    await this.saveAggregate(project, async (manager) => {
      await manager.query(
        `INSERT INTO projects (id, name, description, archived_at, version) VALUES ($1, $2, $3, $4, $5)`,
        [
          project.id,
          project.name.value,
          project.description.value,
          project.archivedAt,
          project.version,
        ],
      );
      await this.upsertMembers(project);
    });
  }

  async findById(id: string): Promise<Project | null> {
    const [row] = await this.manager().query<ProjectRow[]>(
      `SELECT id, name, description, archived_at, version FROM projects WHERE id = $1`,
      [id],
    );
    if (row === undefined) {
      return null;
    }
    const members = await this.manager().query<MemberRow[]>(
      `SELECT user_id, role, joined_at FROM project_members WHERE project_id = $1 ORDER BY joined_at`,
      [id],
    );
    return Project.restore(
      {
        id: row.id,
        name: ProjectName.from(row.name),
        description: ProjectDescription.from(row.description),
        archivedAt: row.archived_at,
        members: members.map((m) => new Member(m.user_id, m.role, m.joined_at)),
      },
      row.version,
    );
  }

  async save(project: Project): Promise<void> {
    await this.saveAggregate(project, async (manager) => {
      const [, updated] = await manager.query<[unknown, number]>(
        `UPDATE projects
         SET name = $1, description = $2, archived_at = $3, version = version + 1, updated_at = now()
         WHERE id = $4 AND version = $5`,
        [
          project.name.value,
          project.description.value,
          project.archivedAt,
          project.id,
          project.version,
        ],
      );
      if (updated === 0) {
        throw new VersionConflict();
      }
      await manager.query(
        `DELETE FROM project_members WHERE project_id = $1 AND NOT (user_id = ANY($2::uuid[]))`,
        [project.id, project.members.map((m) => m.userId)],
      );
      await this.upsertMembers(project);
    });
    project.markSaved();
  }

  private async upsertMembers(project: Project): Promise<void> {
    for (const member of project.members) {
      await this.manager().query(
        `INSERT INTO project_members (project_id, user_id, role, joined_at) VALUES ($1, $2, $3, $4)
         ON CONFLICT (project_id, user_id) DO UPDATE SET role = EXCLUDED.role`,
        [project.id, member.userId, member.role, member.joinedAt],
      );
    }
  }
}
