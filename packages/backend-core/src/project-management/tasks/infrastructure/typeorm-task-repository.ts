import { VersionConflict } from '../../../platform/domain/version-conflict.js';
import { TypeOrmRepository } from '../../../platform/infrastructure/persistence/typeorm-repository.js';
import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';
import type { TaskRepository } from '../application/ports/out/task-repository.js';
import { DueDate } from '../domain/due-date.js';
import type { Priority } from '../domain/priority.js';
import { Task } from '../domain/task.js';
import { TaskDescription } from '../domain/task-description.js';
import type { TaskStatus } from '../domain/task-status.js';
import { TaskTitle } from '../domain/task-title.js';

type TaskRow = {
  id: string;
  project_id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  assignee_id: string | null;
  due_date: string | null;
  import_id: string | null;
  deleted_at: Date | null;
  version: number;
};

export class TypeOrmTaskRepository extends TypeOrmRepository implements TaskRepository {
  constructor(unitOfWork: TypeOrmUnitOfWork) {
    super(unitOfWork);
  }

  async add(task: Task): Promise<void> {
    await this.saveAggregate(task, async (manager) => {
      await manager.query(
        `INSERT INTO tasks (id, project_id, title, description, status, priority, assignee_id, due_date, import_id, version)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          task.id,
          task.projectId,
          task.title.value,
          task.description.value,
          task.status,
          task.priority,
          task.assigneeId,
          task.dueDate?.value ?? null,
          task.importId,
          task.version,
        ],
      );
    });
  }

  async findById(projectId: string, taskId: string): Promise<Task | null> {
    const [row] = await this.manager().query<TaskRow[]>(
      `SELECT id, project_id, title, description, status, priority, assignee_id,
              to_char(due_date, 'YYYY-MM-DD') AS due_date, import_id, deleted_at, version
       FROM tasks WHERE project_id = $1 AND id = $2 AND deleted_at IS NULL`,
      [projectId, taskId],
    );
    if (row === undefined) {
      return null;
    }
    return Task.restore(
      {
        id: row.id,
        projectId: row.project_id,
        title: TaskTitle.from(row.title),
        description: TaskDescription.from(row.description),
        status: row.status,
        priority: row.priority,
        assigneeId: row.assignee_id,
        dueDate: row.due_date === null ? null : DueDate.from(row.due_date),
        importId: row.import_id,
        deletedAt: row.deleted_at,
      },
      row.version,
    );
  }

  async save(task: Task): Promise<void> {
    await this.saveAggregate(task, async (manager) => {
      const [, updated] = await manager.query<[unknown, number]>(
        `UPDATE tasks
         SET title = $1, description = $2, status = $3, priority = $4, assignee_id = $5, due_date = $6,
             deleted_at = $7, version = version + 1, updated_at = now()
         WHERE project_id = $8 AND id = $9 AND version = $10 AND deleted_at IS NULL`,
        [
          task.title.value,
          task.description.value,
          task.status,
          task.priority,
          task.assigneeId,
          task.dueDate?.value ?? null,
          task.deletedAt,
          task.projectId,
          task.id,
          task.version,
        ],
      );
      if (updated === 0) {
        throw new VersionConflict();
      }
    });
    task.markSaved();
  }
}
