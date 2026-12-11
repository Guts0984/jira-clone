import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';

export const meQueryKey = ['me'] as const;

export function meQueryOptions() {
  return queryOptions({
    queryKey: meQueryKey,
    queryFn: async () => unwrap(await apiClient.GET('/api/v1/auth/me')),
  });
}
