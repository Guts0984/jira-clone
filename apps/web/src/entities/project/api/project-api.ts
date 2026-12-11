import type { components } from '@app/contracts';
import { unwrap } from '@/api/api-error';
import { API_PATHS } from '@/api/api-paths';
import { apiClient } from '@/api/browser-client';

export async function createProject(body: components['schemas']['CreateProjectDto']) {
  return unwrap(await apiClient.POST(API_PATHS.projects, { body }));
}

export async function updateProject(
  projectId: string,
  body: components['schemas']['UpdateProjectDto'],
) {
  return unwrap(
    await apiClient.PATCH(API_PATHS.project, {
      params: { path: { projectId } },
      body,
    }),
  );
}
