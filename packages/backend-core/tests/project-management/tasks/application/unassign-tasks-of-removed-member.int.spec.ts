import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { openTestDatabase, type TestDatabase } from '../../../../test-setup/test-database.js';
import { ProcessMessage } from '../../../../src/platform/application/process-message.js';
import { TypeOrmOutboxStore } from '../../../../src/platform/infrastructure/persistence/typeorm-outbox-store.js';
import { UnassignTasksOfRemovedMember } from '../../../../src/project-management/tasks/application/policies/unassign-tasks-of-removed-member.js';
import type { TaskRepository } from '../../../../src/project-management/tasks/application/ports/out/task-repository.js';
import { TypeOrmProjectAccess } from '../../../../src/project-management/tasks/infrastructure/typeorm-project-access.js';
import { TypeOrmTaskQueries } from '../../../../src/project-management/tasks/infrastructure/typeorm-task-queries.js';
import { TypeOrmTaskRepository } from '../../../../src/project-management/tasks/infrastructure/typeorm-task-repository.js';

describe('policy: unassign tasks of a removed member (#8, #21)', () => {
  let db: TestDatabase;
  const ann = randomUUID();
  const bob = randomUUID();

  const sql = <T = unknown>(text: string, params: unknown[] = []) =>
    db.dataSource.query<T[]>(text, params);

  const policy = (tasks: TaskRepository = new TypeOrmTaskRepository(db.unitOfWork)) =>
    new UnassignTasksOfRemovedMember(
      db.unitOfWork,
      tasks,
      new TypeOrmTaskQueries(db.unitOfWork),
      new TypeOrmProjectAccess(db.unitOfWork),
      { now: () => new Date() },
    );

  async function projectWithBobsTasks(
    count: number,
  ): Promise<{ project: string; tasks: string[] }> {
    const project = randomUUID();
    await sql(`INSERT INTO projects (id, name, version) VALUES ($1, 'P', 1)`, [project]);
    await sql(
      `INSERT INTO project_members (project_id, user_id, role, joined_at)
       VALUES ($1, $2, 'OWNER', now()), ($1, $3, 'MEMBER', now())`,
      [project, ann, bob],
    );
    const tasks: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const id = randomUUID();
      await sql(
        `INSERT INTO tasks (id, project_id, title, assignee_id, version) VALUES ($1, $2, 'Task', $3, 1)`,
        [id, project, bob],
      );
      tasks.push(id);
    }
    return { project, tasks };
  }

  const removeBob = (project: string) =>
    sql(`DELETE FROM project_members WHERE project_id = $1 AND user_id = $2`, [project, bob]);

  const assignees = async (project: string) =>
    (
      await sql<{ assignee_id: string | null }>(
        `SELECT assignee_id FROM tasks WHERE project_id = $1`,
        [project],
      )
    ).map((row) => row.assignee_id);

  const unassignedRows = async (project: string) =>
    (
      await sql<{ n: number }>(
        `SELECT count(*)::int AS n FROM activity_logs WHERE project_id = $1 AND action = 'TaskUnassigned'`,
        [project],
      )
    )[0]!.n;

  beforeAll(async () => {
    db = await openTestDatabase();
    await db.truncateAll();
    for (const [id, name] of [
      [ann, 'ann'],
      [bob, 'bob'],
    ] as const) {
      await sql(
        `INSERT INTO users (id, email, display_name, password_hash, version) VALUES ($1, $2, $3, 'h', 1)`,
        [id, `${name}-policy@example.com`, name],
      );
    }
  });

  afterAll(() => db.close());

  it('unassigns all 3 tasks, writes 3 activity rows, marks the message processed; re-delivery changes nothing', async () => {
    const { project } = await projectWithBobsTasks(3);
    await removeBob(project);
    const messageId = randomUUID();
    await sql(
      `INSERT INTO outbox_messages (id, type, payload, occurred_at, published_at) VALUES ($1, 'MemberRemoved', $2, now(), now())`,
      [messageId, { projectId: project, userId: bob }],
    );
    const process = new ProcessMessage(db.unitOfWork, new TypeOrmOutboxStore(db.unitOfWork), {
      MemberRemoved: async (payload) => {
        await policy().execute({
          projectId: String(payload.projectId),
          userId: String(payload.userId),
        });
      },
    });
    const message = {
      id: messageId,
      type: 'MemberRemoved',
      payload: { projectId: project, userId: bob },
    };

    await process.execute(message);
    expect(await assignees(project)).toEqual([null, null, null]);
    expect(await unassignedRows(project)).toBe(3);
    const [outbox] = await sql<{ done: boolean }>(
      `SELECT processed_at IS NOT NULL AS done FROM outbox_messages WHERE id = $1`,
      [messageId],
    );
    expect(outbox!.done).toBe(true);

    await process.execute(message);
    expect(await unassignedRows(project)).toBe(3);
  });

  it('skips when the person was added again before the policy ran', async () => {
    const { project } = await projectWithBobsTasks(2);
    expect(await policy().execute({ projectId: project, userId: bob })).toBe(0);
    expect(await assignees(project)).toEqual([bob, bob]);
  });

  it('retries after a concurrent edit and keeps that edit', async () => {
    const { project, tasks } = await projectWithBobsTasks(1);
    await removeBob(project);
    const real = new TypeOrmTaskRepository(db.unitOfWork);
    let interfered = false;
    const racing: TaskRepository = {
      add: (task) => real.add(task),
      save: (task) => real.save(task),
      findById: async (projectId, taskId) => {
        const task = await real.findById(projectId, taskId);
        if (!interfered) {
          interfered = true;
          await sql(`UPDATE tasks SET title = 'Edited', version = version + 1 WHERE id = $1`, [
            taskId,
          ]);
        }
        return task;
      },
    };

    expect(await policy(racing).execute({ projectId: project, userId: bob })).toBe(1);
    const [row] = await sql<{ title: string; assignee_id: string | null; version: number }>(
      `SELECT title, assignee_id, version FROM tasks WHERE id = $1`,
      [tasks[0]],
    );
    expect(row).toEqual({ title: 'Edited', assignee_id: null, version: 3 });
  });
});
