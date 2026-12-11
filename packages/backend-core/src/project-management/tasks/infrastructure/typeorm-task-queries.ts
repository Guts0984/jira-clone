import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';
import type { TaskQueries, TaskView } from '../application/ports/out/task-queries.js';
import type { Priority } from '../domain/priority.js';
import type { TaskStatus } from '../domain/task-status.js';

type TaskViewRow = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  assignee_id: string | null;
  assignee_name: string | null;
  assignee_is_member: boolean;
  due_date: string | null;
  import_id: string | null;
  version: number;
  created_at: Date;
  updated_at: Date;
};

export class TypeOrmTaskQueries implements TaskQueries {
  constructor(private readonly unitOfWork: TypeOrmUnitOfWork) {}

  async findById(projectId: string, taskId: string): Promise<TaskView | null> {
    const [row] = await this.unitOfWork.manager().query<TaskViewRow[]>(
      `SELECT t.id, t.title, t.description, t.status, t.priority, t.assignee_id,
              u.display_name AS assignee_name, (m.user_id IS NOT NULL) AS assignee_is_member,
              to_char(t.due_date, 'YYYY-MM-DD') AS due_date, t.import_id, t.version, t.created_at, t.updated_at
       FROM tasks t
       LEFT JOIN users u ON u.id = t.assignee_id
       LEFT JOIN project_members m ON m.project_id = t.project_id AND m.user_id = t.assignee_id
       WHERE t.project_id = $1 AND t.id = $2 AND t.deleted_at IS NULL`,
      [projectId, taskId],
    );
    if (row === undefined) {
      return null;
    }
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      status: row.status,
      priority: row.priority,
      assignee:
        row.assignee_id === null
          ? null
          : {
              userId: row.assignee_id,
              displayName: row.assignee_name ?? '',
              isMember: row.assignee_is_member,
            },
      dueDate: row.due_date,
      importId: row.import_id,
      version: row.version,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async findIdsAssignedTo(projectId: string, userId: string): Promise<string[]> {
    const rows = await this.unitOfWork.manager().query<{ id: string }[]>(
      `SELECT id FROM tasks
       WHERE project_id = $1 AND assignee_id = $2 AND deleted_at IS NULL
       ORDER BY id`,
      [projectId, userId],
    );
    return rows.map((row) => row.id);
  }
}
