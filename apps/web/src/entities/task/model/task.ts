import type { components } from '@app/contracts';

export type Task = components['schemas']['TaskDto'];
export type TaskSummary = components['schemas']['TaskSummaryDto'];
export type TaskStatus = TaskSummary['status'];
export type Priority = TaskSummary['priority'];

export const STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
export const PRIORITIES: Priority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW: 'In Review',
  DONE: 'Done',
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
};

export const NEXT_STATUSES: Record<TaskStatus, TaskStatus[]> = {
  TODO: ['IN_PROGRESS'],
  IN_PROGRESS: ['IN_REVIEW'],
  IN_REVIEW: ['DONE', 'IN_PROGRESS'],
  DONE: ['TODO'],
};

export const canMoveTo = (from: TaskStatus, to: TaskStatus) => NEXT_STATUSES[from].includes(to);
