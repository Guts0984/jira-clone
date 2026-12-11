import type { Task } from '../../../domain/task.js';

export interface TaskRepository {
  add(task: Task): Promise<void>;
  /** Visible tasks only: a deleted task is "not found" (#32). */
  findById(projectId: string, taskId: string): Promise<Task | null>;
  /** Conditional UPDATE on the loaded version; 0 rows → VersionConflict. */
  save(task: Task): Promise<void>;
}

export const TASK_REPOSITORY = Symbol('TASK_REPOSITORY');
