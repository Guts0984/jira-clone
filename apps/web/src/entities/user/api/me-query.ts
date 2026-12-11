import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@/api/api-error';
import { API_PATHS } from '@/api/api-paths';
import { apiClient } from '@/api/browser-client';

export const meQueryKey = ['me'] as const;

export function meQueryOptions() {
  return queryOptions({
    queryKey: meQueryKey,
    queryFn: async () => unwrap(await apiClient.GET(API_PATHS.me)),
  });
}
