import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';

export const memberKeys = {
  list: (projectId: string) => ['projects', projectId, 'members'] as const,
};

export function membersQueryOptions(projectId: string) {
  return queryOptions({
    queryKey: memberKeys.list(projectId),
    queryFn: async () =>
      unwrap(
        await apiClient.GET('/api/v1/projects/{projectId}/members', {
          params: { path: { projectId }, query: { limit: 100 } },
        }),
      ),
  });
}
