import type { Priority } from '../../../domain/priority.js';
import type { TaskStatus } from '../../../domain/task-status.js';

export type TaskView = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  /** `isMember: false` = a former member, until the unassign policy runs (#36). */
  assignee: { userId: string; displayName: string; isMember: boolean } | null;
  dueDate: string | null;
  importId: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
};

export interface TaskQueries {
  findById(projectId: string, taskId: string): Promise<TaskView | null>;
}

export const TASK_QUERIES = Symbol('TASK_QUERIES');
