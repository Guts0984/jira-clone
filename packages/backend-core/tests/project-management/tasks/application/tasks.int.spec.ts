import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { openTestDatabase, type TestDatabase } from '../../../../test-setup/test-database.js';
import { VersionConflict } from '../../../../src/platform/domain/version-conflict.js';
import { ProjectNotFound } from '../../../../src/project-management/projects/domain/errors.js';
import { ChangeTaskStatus } from '../../../../src/project-management/tasks/application/use-cases/change-task-status.js';
import { CreateTask } from '../../../../src/project-management/tasks/application/use-cases/create-task.js';
import { EditTask } from '../../../../src/project-management/tasks/application/use-cases/edit-task.js';
import type { TaskDeps } from '../../../../src/project-management/tasks/application/use-cases/task-use-case.js';
import {
  AssigneeNotMember,
  TaskInvalidTransition,
} from '../../../../src/project-management/tasks/domain/errors.js';
import { TypeOrmProjectAccess } from '../../../../src/project-management/tasks/infrastructure/typeorm-project-access.js';
import { TypeOrmTaskQueries } from '../../../../src/project-management/tasks/infrastructure/typeorm-task-queries.js';
import { TypeOrmTaskRepository } from '../../../../src/project-management/tasks/infrastructure/typeorm-task-repository.js';

describe('tasks: ChangeTaskStatus flow (AC03-AC06)', () => {
  let db: TestDatabase;
  let deps: TaskDeps;
  const ann = randomUUID();
  const bob = randomUUID();
  const outsider = randomUUID();
  const project = randomUUID();
  const otherProject = randomUUID();

  const sql = (text: string, params: unknown[] = []) => db.dataSource.query(text, params);
  const taskRow = async (id: string) =>
    (
      (await sql(`SELECT status, version FROM tasks WHERE id = $1`, [id])) as {
        status: string;
        version: number;
      }[]
    )[0];
  const activityCount = async (id: string) =>
    (
      (await sql(`SELECT count(*)::int AS n FROM activity_logs WHERE entity_id = $1`, [id])) as {
        n: number;
      }[]
    )[0]!.n;
  const newTask = (actorId = ann) =>
    new CreateTask(deps).execute({ actorId, projectId: project, title: 'Ship it' });

  beforeAll(async () => {
    db = await openTestDatabase();
    await db.truncateAll();
    deps = {
      unitOfWork: db.unitOfWork,
      tasks: new TypeOrmTaskRepository(db.unitOfWork),
      queries: new TypeOrmTaskQueries(db.unitOfWork),
      access: new TypeOrmProjectAccess(db.unitOfWork),
      clock: { now: () => new Date() },
    };
    for (const [id, name] of [
      [ann, 'ann'],
      [bob, 'bob'],
      [outsider, 'out'],
    ] as const) {
      await sql(
        `INSERT INTO users (id, email, display_name, password_hash, version) VALUES ($1, $2, $3, 'h', 1)`,
        [id, `${name}-tasks@example.com`, name],
      );
    }
    await sql(`INSERT INTO projects (id, name, version) VALUES ($1, 'P', 1), ($2, 'Other', 1)`, [
      project,
      otherProject,
    ]);
    await sql(
      `INSERT INTO project_members (project_id, user_id, role, joined_at)
       VALUES ($1, $2, 'OWNER', now()), ($1, $3, 'MEMBER', now()), ($4, $5, 'OWNER', now())`,
      [project, ann, bob, otherProject, outsider],
    );
  });

  afterAll(() => db.close());

  it('AC03: an invalid transition leaves the task unchanged', async () => {
    const task = await newTask();
    await expect(
      new ChangeTaskStatus(deps).execute({
        actorId: ann,
        projectId: project,
        taskId: task.id,
        version: 1,
        status: 'DONE',
      }),
    ).rejects.toThrow(TaskInvalidTransition);
    expect(await taskRow(task.id)).toEqual({ status: 'TODO', version: 1 });
  });

  it('AC04: two parallel updates of the same version → one wins, one VERSION_CONFLICT', async () => {
    const task = await newTask();
    const change = () =>
      new ChangeTaskStatus(deps).execute({
        actorId: ann,
        projectId: project,
        taskId: task.id,
        version: 1,
        status: 'IN_PROGRESS',
      });
    const results = await Promise.allSettled([change(), change()]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const failed = results.find((r) => r.status === 'rejected');
    expect(failed?.reason).toBeInstanceOf(VersionConflict);
    expect(await taskRow(task.id)).toEqual({ status: 'IN_PROGRESS', version: 2 });
  });

  it('AC05: if writing the activity row fails, the task change rolls back', async () => {
    const task = await newTask();
    const before = await activityCount(task.id);
    await sql(
      `ALTER TABLE activity_logs ADD CONSTRAINT test_no_status CHECK (action <> 'TaskStatusChanged') NOT VALID`,
    );
    try {
      await expect(
        new ChangeTaskStatus(deps).execute({
          actorId: ann,
          projectId: project,
          taskId: task.id,
          version: 1,
          status: 'IN_PROGRESS',
        }),
      ).rejects.toThrow();
    } finally {
      await sql(`ALTER TABLE activity_logs DROP CONSTRAINT test_no_status`);
    }
    expect(await taskRow(task.id)).toEqual({ status: 'TODO', version: 1 });
    expect(await activityCount(task.id)).toBe(before);
  });

  it('AC06: an assignee from another project is rejected', async () => {
    await expect(
      new CreateTask(deps).execute({
        actorId: ann,
        projectId: project,
        title: 'X',
        assigneeId: outsider,
      }),
    ).rejects.toThrow(AssigneeNotMember);
    const task = await newTask();
    await expect(
      new EditTask(deps).execute({
        actorId: ann,
        projectId: project,
        taskId: task.id,
        version: 1,
        assigneeId: outsider,
      }),
    ).rejects.toThrow(AssigneeNotMember);
    const edited = await new EditTask(deps).execute({
      actorId: ann,
      projectId: project,
      taskId: task.id,
      version: 1,
      assigneeId: bob,
    });
    expect(edited.assignee).toEqual({ userId: bob, displayName: 'bob', isMember: true });
  });

  it('a member being removed: their status change waits for the removal, then is rejected (404)', async () => {
    const task = await newTask(bob);
    const removal = db.dataSource.createQueryRunner();
    await removal.connect();
    await removal.startTransaction();
    await removal.query(`DELETE FROM project_members WHERE project_id = $1 AND user_id = $2`, [
      project,
      bob,
    ]);

    let settled = false;
    const change = new ChangeTaskStatus(deps)
      .execute({
        actorId: bob,
        projectId: project,
        taskId: task.id,
        version: 1,
        status: 'IN_PROGRESS',
      })
      .finally(() => (settled = true));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(settled).toBe(false);

    await removal.commitTransaction();
    await removal.release();
    await expect(change).rejects.toThrow(ProjectNotFound);
    expect(await taskRow(task.id)).toEqual({ status: 'TODO', version: 1 });
  });
});
