'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { membersQueryOptions } from '@/entities/member/api/member-queries';
import { taskKeys } from '@/entities/task/api/task-queries';
import {
  EMPTY_TASK,
  type TaskValues,
  taskSchema,
  toCreateBody,
} from '@/entities/task/model/task-schema';
import { TaskFields } from '@/entities/task/ui/task-fields';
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
import { FieldGroup } from '@/ui/field';
import { FormAlert } from '@/ui/form-alert';

export function CreateTaskDialog({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { data: members } = useQuery(membersQueryOptions(projectId));
  const form = useForm<TaskValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: EMPTY_TASK,
  });

  async function onSubmit(values: TaskValues) {
    try {
      const task = unwrap(
        await apiClient.POST('/api/v1/projects/{projectId}/tasks', {
          params: { path: { projectId } },
          body: toCreateBody(values),
        }),
      );
      await queryClient.invalidateQueries({ queryKey: taskKeys.all(projectId) });
      toast.success(`Task “${task.title}” created.`);
      setOpen(false);
      form.reset();
    } catch (error) {
      showFormError(form, error, { fieldCodes: { ASSIGNEE_NOT_MEMBER: 'assigneeId' } });
    }
  }

  const { isSubmitting, errors } = form.formState;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden />
          New task
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New task</DialogTitle>
          <DialogDescription>It starts in To Do.</DialogDescription>
        </DialogHeader>
        <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
          <FieldGroup>
            <FormAlert message={errors.root?.message} />
            <TaskFields
              control={form.control}
              assignees={(members?.items ?? []).map((member) => ({
                value: member.userId,
                label: member.displayName,
              }))}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
                Create task
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
