import type { paths } from '@app/contracts';
import { queryOptions } from '@tanstack/react-query';
import type { Client } from 'openapi-fetch';
import { unwrap } from '@/api/api-error';
import { API_PATHS } from '@/api/api-paths';
import { apiClient } from '@/api/browser-client';

export type ProjectListFilter = { page: number; archived?: boolean };

export const projectKeys = {
  all: ['projects'] as const,
  list: (filter: ProjectListFilter) => ['projects', 'list', filter] as const,
  detail: (projectId: string) => ['projects', projectId] as const,
};

export const PROJECTS_PAGE_SIZE = 12;

export function projectListQueryOptions(filter: ProjectListFilter) {
  return queryOptions({
    queryKey: projectKeys.list(filter),
    queryFn: async () =>
      unwrap(
        await apiClient.GET(API_PATHS.projects, {
          params: {
            query: {
              page: filter.page,
              limit: PROJECTS_PAGE_SIZE,
              ...(filter.archived === undefined ? {} : { archived: filter.archived }),
            },
          },
        }),
      ),
  });
}

export function projectQueryOptions(projectId: string, client: Client<paths> = apiClient) {
  return queryOptions({
    queryKey: projectKeys.detail(projectId),
    queryFn: async () =>
      unwrap(await client.GET(API_PATHS.project, { params: { path: { projectId } } })),
  });
}
