import { z } from 'zod';
import type { Task } from './task';

export const UNASSIGNED = 'none';

export const taskSchema = z.object({
  title: z.string().trim().min(1, 'Enter a title.').max(150, 'Use at most 150 characters.'),
  description: z.string().max(5000, 'Use at most 5000 characters.'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  assigneeId: z.string(),
  dueDate: z.string(),
});

export type TaskValues = z.infer<typeof taskSchema>;

export const EMPTY_TASK: TaskValues = {
  title: '',
  description: '',
  priority: 'MEDIUM',
  assigneeId: UNASSIGNED,
  dueDate: '',
};

export function toTaskValues(task: Task): TaskValues {
  return {
    title: task.title,
    description: task.description,
    priority: task.priority,
    assigneeId: task.assignee?.userId ?? UNASSIGNED,
    dueDate: task.dueDate ?? '',
  };
}

export function toCreateBody(values: TaskValues) {
  return {
    title: values.title,
    description: values.description,
    priority: values.priority,
    ...(values.assigneeId === UNASSIGNED ? {} : { assigneeId: values.assigneeId }),
    ...(values.dueDate === '' ? {} : { dueDate: values.dueDate }),
  };
}

export function toEditBody(task: Task, values: TaskValues) {
  const assigneeId = values.assigneeId === UNASSIGNED ? null : values.assigneeId;
  return {
    version: task.version,
    title: values.title,
    description: values.description,
    priority: values.priority,
    dueDate: values.dueDate === '' ? null : values.dueDate,
    ...(assigneeId === (task.assignee?.userId ?? null) ? {} : { assigneeId }),
  };
}
