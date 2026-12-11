import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import type { TaskListQuery } from '../model/task-filter';

export const taskKeys = {
  all: (projectId: string) => ['projects', projectId, 'tasks'] as const,
  list: (projectId: string, query: TaskListQuery) =>
    ['projects', projectId, 'tasks', 'list', query] as const,
  detail: (projectId: string, taskId: string) =>
    ['projects', projectId, 'tasks', 'detail', taskId] as const,
};

export function taskListQueryOptions(projectId: string, query: TaskListQuery) {
  return queryOptions({
    queryKey: taskKeys.list(projectId, query),
    queryFn: async () =>
      unwrap(
        await apiClient.GET('/api/v1/projects/{projectId}/tasks', {
          params: { path: { projectId }, query },
        }),
      ),
  });
}

export function taskQueryOptions(projectId: string, taskId: string) {
  return queryOptions({
    queryKey: taskKeys.detail(projectId, taskId),
    queryFn: async () =>
      unwrap(
        await apiClient.GET('/api/v1/projects/{projectId}/tasks/{taskId}', {
          params: { path: { projectId, taskId } },
        }),
      ),
  });
}
