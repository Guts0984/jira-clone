import type { components } from '@app/contracts';
import { unwrap } from '@/api/api-error';
import { API_PATHS } from '@/api/api-paths';
import { apiClient } from '@/api/browser-client';

export async function requestImport(projectId: string, file: File) {
  const form = new FormData();
  form.append('file', file);
  return unwrap(
    await apiClient.POST(API_PATHS.imports, {
      params: { path: { projectId } },
      body: form as unknown as components['schemas']['RequestImportDto'],
    }),
  );
}
