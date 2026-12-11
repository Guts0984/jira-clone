import type { Page, PageRequest } from '../../../../../platform/application/page.js';
import type { Priority } from '../../../domain/priority.js';
import type { TaskStatus } from '../../../domain/task-status.js';

export type TaskView = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  assignee: { userId: string; displayName: string; isMember: boolean } | null;
  dueDate: string | null;
  importId: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
};

export type TaskSummaryView = Omit<TaskView, 'description' | 'importId'>;

export const TASK_SORT_FIELDS = ['createdAt', 'updatedAt', 'dueDate', 'priority', 'title'] as const;
export type TaskSortField = (typeof TASK_SORT_FIELDS)[number];

export type TaskListFilter = {
  statuses?: TaskStatus[];
  priorities?: Priority[];
  assigneeId?: string;
  q?: string;
  sort: { field: TaskSortField; descending: boolean };
};

export interface TaskQueries {
  list(
    projectId: string,
    filter: TaskListFilter,
    page: PageRequest,
  ): Promise<Page<TaskSummaryView>>;
  findById(projectId: string, taskId: string): Promise<TaskView | null>;
  findIdsAssignedTo(projectId: string, userId: string): Promise<string[]>;
}

export const TASK_QUERIES = Symbol('TASK_QUERIES');
