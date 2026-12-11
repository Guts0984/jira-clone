'use client';

import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError, unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { taskKeys } from '@/entities/task/api/task-queries';
import {
  STATUS_LABELS,
  type Task,
  type TaskStatus,
  type TaskSummary,
} from '@/entities/task/model/task';
import type { TaskListQuery } from '@/entities/task/model/task-filter';

type TaskPage = { items: TaskSummary[]; total: number };
type Change = { task: TaskSummary; status: TaskStatus };

function moveTask(page: TaskPage, query: TaskListQuery, { task, status }: Change): TaskPage {
  const moved = { ...task, status };
  const present = page.items.some((item) => item.id === task.id);
  const fits = !query.status || query.status.includes(status);
  if (present && fits) {
    return { ...page, items: page.items.map((item) => (item.id === task.id ? moved : item)) };
  }
  if (present) {
    return {
      items: page.items.filter((item) => item.id !== task.id),
      total: page.total - 1,
    };
  }
  if (fits && query.status) {
    return { items: [moved, ...page.items], total: page.total + 1 };
  }
  return page;
}

function errorMessage(error: Error, change: Change): string {
  if (error instanceof ApiError && error.code === 'VERSION_CONFLICT') {
    return 'Task was changed by someone else. Showing the latest version.';
  }
  if (error instanceof ApiError && error.code === 'TASK_INVALID_TRANSITION') {
    return `A task can't go from ${STATUS_LABELS[change.task.status]} to ${STATUS_LABELS[change.status]}.`;
  }
  return 'Could not change the status. Please try again.';
}

export function useChangeTaskStatus(projectId: string) {
  return useMutation({
    mutationFn: async ({ task, status }: Change) =>
      unwrap(
        await apiClient.PATCH('/api/v1/projects/{projectId}/tasks/{taskId}/status', {
          params: { path: { projectId, taskId: task.id } },
          body: { status, version: task.version },
        }),
      ),
    onMutate: async (change, { client }) => {
      await client.cancelQueries({ queryKey: taskKeys.all(projectId) });
      const snapshot = client.getQueriesData({ queryKey: taskKeys.all(projectId) });
      for (const [key, data] of snapshot) {
        if (data === undefined) {
          continue;
        }
        if (key[3] === 'list') {
          client.setQueryData(key, moveTask(data as TaskPage, key[4] as TaskListQuery, change));
        } else if (key[4] === change.task.id) {
          client.setQueryData(key, { ...(data as Task), status: change.status });
        }
      }
      return { snapshot };
    },
    onError: (error, change, result, { client }) => {
      result?.snapshot.forEach(([key, data]) => client.setQueryData(key, data));
      toast.error(errorMessage(error, change));
    },
    onSettled: (_data, _error, _change, _result, { client }) =>
      client.invalidateQueries({ queryKey: taskKeys.all(projectId) }),
  });
}
