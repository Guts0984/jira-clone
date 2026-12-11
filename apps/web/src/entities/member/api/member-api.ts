import type { components } from '@app/contracts';
import { unwrap } from '@/api/api-error';
import { API_PATHS } from '@/api/api-paths';
import { apiClient } from '@/api/browser-client';

export async function addMember(projectId: string, body: components['schemas']['AddMemberDto']) {
  return unwrap(
    await apiClient.POST(API_PATHS.members, {
      params: { path: { projectId } },
      body,
    }),
  );
}

export async function changeMemberRole(
  projectId: string,
  userId: string,
  body: components['schemas']['ChangeMemberRoleDto'],
) {
  return unwrap(
    await apiClient.PATCH(API_PATHS.member, {
      params: { path: { projectId, userId } },
      body,
    }),
  );
}

export async function removeMember(projectId: string, userId: string) {
  unwrap(
    await apiClient.DELETE(API_PATHS.member, {
      params: { path: { projectId, userId } },
    }),
  );
}
