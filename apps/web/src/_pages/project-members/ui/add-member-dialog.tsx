'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, UserPlus } from 'lucide-react';
import { useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { memberKeys } from '@/entities/member/api/member-queries';
import type { GrantableRole } from '@/entities/member/model/member';
import { ROLE_LABELS } from '@/entities/project/model/project';
import { showFormError } from '@/helpers/show-form-error';
import { Button } from '@/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/ui/field';
import { FormAlert } from '@/ui/form-alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/ui/select';
import { TextField } from '@/ui/text-field';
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
  const [open, setOpen] = useState(false);
  const roleId = useId();
  const queryClient = useQueryClient();
  const form = useForm<AddMemberValues>({
    resolver: zodResolver(addMemberSchema),
    defaultValues: { email: '', role: 'MEMBER' },
  });

  async function onSubmit(values: AddMemberValues) {
    try {
      const member = unwrap(
        await apiClient.POST('/api/v1/projects/{projectId}/members', {
          params: { path: { projectId } },
          body: values,
        }),
      );
      await queryClient.invalidateQueries({ queryKey: memberKeys.list(projectId) });
      toast.success(`${member.displayName} joined as ${ROLE_LABELS[member.role]}.`);
      setOpen(false);
      form.reset();
    } catch (error) {
      showFormError(form, error, {
        messages: MESSAGES,
        fieldCodes: { USER_NOT_FOUND: 'email', ALREADY_MEMBER: 'email' },
      });
    }
  }

  const { isSubmitting, errors } = form.formState;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus aria-hidden />
          Add member
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add a member</DialogTitle>
          <DialogDescription>
            They need an account already. Add them by the email they signed up with.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
          <FieldGroup>
            <FormAlert message={errors.root?.message} />
            <TextField
              control={form.control}
              name="email"
              label="Email"
              type="email"
              autoComplete="off"
            />
            <Controller
              control={form.control}
              name="role"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor={roleId}>Role</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id={roleId} className="w-full">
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
                </Field>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
                Add member
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
