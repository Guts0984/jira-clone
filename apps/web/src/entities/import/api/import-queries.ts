import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@/api/api-error';
import { API_PATHS } from '@/api/api-paths';
import { apiClient } from '@/api/browser-client';
import { IMPORT_POLL_MS, IMPORT_REPORT_PAGE_SIZE, isFinished } from '../model/import';

export const importKeys = {
  detail: (projectId: string, importId: string, page: number) =>
    ['projects', projectId, 'imports', importId, { page }] as const,
};

export function importQueryOptions(projectId: string, importId: string, page: number) {
  return queryOptions({
    queryKey: importKeys.detail(projectId, importId, page),
    queryFn: async () =>
      unwrap(
        await apiClient.GET(API_PATHS.import, {
          params: {
            path: { projectId, importId },
            query: { page, limit: IMPORT_REPORT_PAGE_SIZE },
          },
        }),
      ),
    refetchInterval: (query) => (isFinished(query.state.data?.status) ? false : IMPORT_POLL_MS),
  });
}
