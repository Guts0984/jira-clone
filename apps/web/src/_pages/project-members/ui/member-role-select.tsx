'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ApiError } from '@/api/api-error';
import { changeMemberRole } from '@/entities/member/api/member-api';
import { memberKeys } from '@/entities/member/api/member-queries';
import type { GrantableRole, Member } from '@/entities/member/model/member';
import { ROLE_LABELS } from '@/entities/project/model/project';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/ui/select';

export function MemberRoleSelect({
  projectId,
  member,
  roles,
}: {
  projectId: string;
  member: Member;
  roles: GrantableRole[];
}) {
  const [pending, setPending] = useState(false);
  const queryClient = useQueryClient();

  async function changeRole(role: GrantableRole) {
    setPending(true);
    try {
      await changeMemberRole(projectId, member.userId, { role });
      toast.success(`${member.displayName} is now ${ROLE_LABELS[role]}.`);
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : 'Could not change the role. Please try again.',
      );
    } finally {
      setPending(false);
      await queryClient.invalidateQueries({ queryKey: memberKeys.list(projectId) });
    }
  }

  return (
    <Select
      value={member.role}
      disabled={pending}
      onValueChange={(role) => void changeRole(role as GrantableRole)}
    >
      <SelectTrigger size="sm" className="w-32" aria-label={`Role of ${member.displayName}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {roles.map((role) => (
          <SelectItem key={role} value={role}>
            {ROLE_LABELS[role]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
