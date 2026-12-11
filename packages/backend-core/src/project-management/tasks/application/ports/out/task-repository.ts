import type { Task } from '../../../domain/task.js';

export interface TaskRepository {
  add(task: Task): Promise<void>;
  findById(projectId: string, taskId: string): Promise<Task | null>;
  save(task: Task): Promise<void>;
}

export const TASK_REPOSITORY = Symbol('TASK_REPOSITORY');
