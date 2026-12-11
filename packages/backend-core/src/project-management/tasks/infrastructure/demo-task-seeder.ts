import { PRIORITIES } from '../domain/priority.js';
import { TASK_STATUSES } from '../domain/task-status.js';
import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';

export class DemoTaskSeeder {
  constructor(private readonly unitOfWork: TypeOrmUnitOfWork) {}

  async seed(projectId: string, count: number): Promise<number> {
    const manager = this.unitOfWork.manager();
    const [{ existing }] = await manager.query<[{ existing: number }]>(
      `SELECT count(*)::int AS existing FROM tasks WHERE project_id = $1`,
      [projectId],
    );
    if (existing >= count) {
      return 0;
    }
    const missing = count - existing;
    await manager.query(
      `INSERT INTO tasks (id, project_id, title, description, status, priority, assignee_id, due_date,
                          version, created_at, updated_at)
       SELECT gen_random_uuid(), $1,
              (ARRAY['Fix', 'Design', 'Write', 'Review', 'Update', 'Test'])[1 + g % 6] || ' ' ||
              (ARRAY['login page', 'API docs', 'billing', 'onboarding', 'search', 'settings', 'dashboard',
                     'emails'])[1 + (g / 6) % 8] || ' #' || g,
              CASE WHEN g % 4 = 0 THEN 'Details for task ' || g ELSE '' END,
              ($3::text[])[1 + g % cardinality($3::text[])],
              ($4::text[])[1 + (g * 7) % cardinality($4::text[])],
              CASE WHEN g % 5 = 0 THEN NULL ELSE members.ids[1 + g % array_length(members.ids, 1)] END,
              CASE WHEN g % 3 = 0 THEN NULL ELSE current_date + (g % 120 - 30) END,
              1,
              now() - make_interval(mins => g),
              now() - make_interval(mins => g)
       FROM generate_series(1, $2::int) AS g,
            (SELECT array_agg(user_id ORDER BY user_id) AS ids FROM project_members
             WHERE project_id = $1 AND role <> 'VIEWER') AS members`,
      [projectId, missing, TASK_STATUSES, PRIORITIES],
    );
    return missing;
  }
}
