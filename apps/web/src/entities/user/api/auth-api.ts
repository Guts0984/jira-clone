import type { components } from '@app/contracts';
import { unwrap } from '@/api/api-error';
import { API_PATHS } from '@/api/api-paths';
import { apiClient } from '@/api/browser-client';

export async function logIn(body: components['schemas']['LoginDto']) {
  return unwrap(await apiClient.POST(API_PATHS.login, { body }));
}

export async function register(body: components['schemas']['RegisterDto']) {
  return unwrap(await apiClient.POST(API_PATHS.register, { body }));
}

export async function logOut() {
  unwrap(await apiClient.POST(API_PATHS.logout));
}
