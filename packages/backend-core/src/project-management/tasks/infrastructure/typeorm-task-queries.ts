import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';
import type { Page, PageRequest } from '../../../platform/application/page.js';
import type {
  TaskListFilter,
  TaskQueries,
  TaskSortField,
  TaskSummaryView,
  TaskView,
} from '../application/ports/out/task-queries.js';
import { PRIORITIES, type Priority } from '../domain/priority.js';
import type { TaskStatus } from '../domain/task-status.js';

const SORT_COLUMNS: Record<TaskSortField, string> = {
  createdAt: 't.created_at',
  updatedAt: 't.updated_at',
  dueDate: 't.due_date',
  priority: `array_position(ARRAY[${PRIORITIES.map((p) => `'${p}'`).join(', ')}], t.priority)`,
  title: 't.title',
};

const VIEW_COLUMNS = `t.id, t.title, t.description, t.status, t.priority, t.assignee_id,
  u.display_name AS assignee_name, (m.user_id IS NOT NULL) AS assignee_is_member,
  to_char(t.due_date, 'YYYY-MM-DD') AS due_date, t.import_id, t.version, t.created_at, t.updated_at`;

const VIEW_JOINS = `LEFT JOIN users u ON u.id = t.assignee_id
  LEFT JOIN project_members m ON m.project_id = t.project_id AND m.user_id = t.assignee_id`;

const escapeLike = (text: string): string => text.replace(/[\\%_]/g, (char) => `\\${char}`);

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
      `SELECT ${VIEW_COLUMNS} FROM tasks t ${VIEW_JOINS}
       WHERE t.project_id = $1 AND t.id = $2 AND t.deleted_at IS NULL`,
      [projectId, taskId],
    );
    return row === undefined ? null : toView(row);
  }

  async list(
    projectId: string,
    filter: TaskListFilter,
    { page, limit }: PageRequest,
  ): Promise<Page<TaskSummaryView>> {
    const params: unknown[] = [projectId];
    const where = ['t.project_id = $1', 't.deleted_at IS NULL'];
    const add = (condition: (n: string) => string, value: unknown) => {
      params.push(value);
      where.push(condition(`$${params.length}`));
    };
    if (filter.statuses?.length) add((n) => `t.status = ANY(${n})`, filter.statuses);
    if (filter.priorities?.length) add((n) => `t.priority = ANY(${n})`, filter.priorities);
    if (filter.assigneeId === 'none') where.push('t.assignee_id IS NULL');
    else if (filter.assigneeId !== undefined) add((n) => `t.assignee_id = ${n}`, filter.assigneeId);
    if (filter.q) {
      add((n) => `(t.title ILIKE ${n} OR t.description ILIKE ${n})`, `%${escapeLike(filter.q)}%`);
    }
    const direction = filter.sort.descending ? 'DESC' : 'ASC';
    const manager = this.unitOfWork.manager();
    const [{ total }] = await manager.query<[{ total: number }]>(
      `SELECT count(*)::int AS total FROM tasks t WHERE ${where.join(' AND ')}`,
      params,
    );
    const rows = await manager.query<TaskViewRow[]>(
      `SELECT ${VIEW_COLUMNS} FROM tasks t ${VIEW_JOINS}
       WHERE ${where.join(' AND ')}
       ORDER BY ${SORT_COLUMNS[filter.sort.field]} ${direction} NULLS LAST, t.id ${direction}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, (page - 1) * limit],
    );
    return {
      items: rows.map(toSummary),
      total,
      page,
      limit,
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

function toSummary(row: TaskViewRow): TaskSummaryView {
  return {
    id: row.id,
    title: row.title,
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
    version: row.version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toView(row: TaskViewRow): TaskView {
  return { ...toSummary(row), description: row.description, importId: row.import_id };
}
