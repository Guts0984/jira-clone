import type { Clock } from '../../../../platform/application/clock.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import { VersionConflict } from '../../../../platform/domain/version-conflict.js';
import { TaskNotFound } from '../../domain/errors.js';
import type { Task } from '../../domain/task.js';
import type { ProjectAccess } from '../ports/out/project-access.js';
import type { TaskQueries, TaskView } from '../ports/out/task-queries.js';
import type { TaskRepository } from '../ports/out/task-repository.js';
import { authorize } from './authorize.js';

export type TaskDeps = {
  unitOfWork: UnitOfWork;
  tasks: TaskRepository;
  queries: TaskQueries;
  access: ProjectAccess;
  clock: Clock;
};

export type TaskRef = { actorId: string; projectId: string; taskId: string; version: number };

/**
 * The shared flow of every task change (the defense flow):
 * transaction → authorize (FOR SHARE) → load → stale version? 409 → change (domain rule) → conditional UPDATE + activity.
 * The UPDATE's `WHERE version = …` catches the case where another transaction saved in between.
 */
export async function changeTask(
  deps: TaskDeps,
  ref: TaskRef,
  change: (task: Task, now: Date) => void | Promise<void>,
): Promise<TaskView | null> {
  return deps.unitOfWork.run(async () => {
    await authorize(deps.access, ref.projectId, ref.actorId, 'work-on-tasks');
    const task = await deps.tasks.findById(ref.projectId, ref.taskId);
    if (task === null) {
      throw new TaskNotFound();
    }
    if (task.version !== ref.version) {
      throw new VersionConflict();
    }
    await change(task, deps.clock.now());
    await deps.tasks.save(task);
    return deps.queries.findById(ref.projectId, ref.taskId);
  });
}
