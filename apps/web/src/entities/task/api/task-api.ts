import type { components } from '@app/contracts';
import { unwrap } from '@/api/api-error';
import { API_PATHS } from '@/api/api-paths';
import { apiClient } from '@/api/browser-client';

export async function createTask(projectId: string, body: components['schemas']['CreateTaskDto']) {
  return unwrap(
    await apiClient.POST(API_PATHS.tasks, {
      params: { path: { projectId } },
      body,
    }),
  );
}

export async function editTask(
  projectId: string,
  taskId: string,
  body: components['schemas']['EditTaskDto'],
) {
  return unwrap(
    await apiClient.PATCH(API_PATHS.task, {
      params: { path: { projectId, taskId } },
      body,
    }),
  );
}

export async function changeTaskStatus(
  projectId: string,
  taskId: string,
  body: components['schemas']['ChangeTaskStatusDto'],
) {
  return unwrap(
    await apiClient.PATCH(API_PATHS.taskStatus, {
      params: { path: { projectId, taskId } },
      body,
    }),
  );
}

export async function deleteTask(projectId: string, taskId: string, version: number) {
  unwrap(
    await apiClient.DELETE(API_PATHS.task, {
      params: { path: { projectId, taskId }, query: { version } },
    }),
  );
}
