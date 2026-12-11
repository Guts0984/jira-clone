'use client';

import { useQueryClient } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { memberKeys } from '@/entities/member/api/member-queries';
import type { GrantableRole } from '@/entities/member/model/member';
import { ROLE_LABELS } from '@/entities/project/model/project';
import { Button } from '@/ui/button';
import { EmailField } from '@/ui/email-field';
import { FormDialog } from '@/ui/form-dialog';
import { SelectField } from '@/ui/select-field';
import { type AddMemberValues, addMemberSchema } from '../model/add-member-schema';

const MESSAGES = {
  USER_NOT_FOUND: 'Nobody registered this email yet.',
  ALREADY_MEMBER: 'This person is already a member.',
  FORBIDDEN: 'Your role can’t give this role.',
};

export function AddMemberDialog({
  projectId,
  roles,
}: {
  projectId: string;
  roles: GrantableRole[];
}) {
  const queryClient = useQueryClient();

  async function add(values: AddMemberValues) {
    const member = unwrap(
      await apiClient.POST('/api/v1/projects/{projectId}/members', {
        params: { path: { projectId } },
        body: values,
      }),
    );
    await queryClient.invalidateQueries({ queryKey: memberKeys.list(projectId) });
    toast.success(`${member.displayName} joined as ${ROLE_LABELS[member.role]}.`);
  }

  return (
    <FormDialog
      trigger={
        <Button>
          <UserPlus aria-hidden />
          Add member
        </Button>
      }
      title="Add a member"
      description="They need an account already. Add them by the email they signed up with."
      className="sm:max-w-md"
      schema={addMemberSchema}
      defaultValues={{ email: '', role: 'MEMBER' }}
      onSubmit={add}
      errors={{
        messages: MESSAGES,
        fieldCodes: { USER_NOT_FOUND: 'email', ALREADY_MEMBER: 'email' },
      }}
      submitLabel="Add member"
    >
      {(form) => (
        <>
          <EmailField control={form.control} autoComplete="off" />
          <SelectField
            control={form.control}
            name="role"
            label="Role"
            options={roles.map((role) => ({ value: role, label: ROLE_LABELS[role] }))}
          />
        </>
      )}
    </FormDialog>
  );
}
