'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { ApiError, unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { membersQueryOptions } from '@/entities/member/api/member-queries';
import { taskKeys } from '@/entities/task/api/task-queries';
import type { Task } from '@/entities/task/model/task';
import {
  type TaskValues,
  taskSchema,
  toEditBody,
  toTaskValues,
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

export function EditTaskDialog({ projectId, task }: { projectId: string; task: Task }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { data: members } = useQuery(membersQueryOptions(projectId));
  const form = useForm<TaskValues>({
    resolver: zodResolver(taskSchema),
    values: toTaskValues(task),
  });

  const assignees = (members?.items ?? []).map((member) => ({
    value: member.userId,
    label: member.displayName,
  }));
  if (task.assignee && !task.assignee.isMember) {
    assignees.push({
      value: task.assignee.userId,
      label: `${task.assignee.displayName} (former member)`,
    });
  }

  async function onSubmit(values: TaskValues) {
    try {
      const updated = unwrap(
        await apiClient.PATCH('/api/v1/projects/{projectId}/tasks/{taskId}', {
          params: { path: { projectId, taskId: task.id } },
          body: toEditBody(task, values),
        }),
      );
      queryClient.setQueryData(taskKeys.detail(projectId, task.id), updated);
      await queryClient.invalidateQueries({ queryKey: taskKeys.all(projectId) });
      toast.success('Task saved.');
      setOpen(false);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'VERSION_CONFLICT') {
        await queryClient.invalidateQueries({ queryKey: taskKeys.detail(projectId, task.id) });
      }
      showFormError(form, error, {
        messages: {
          VERSION_CONFLICT:
            'Someone changed this task meanwhile. We loaded the latest version: check it and save again.',
        },
        fieldCodes: { ASSIGNEE_NOT_MEMBER: 'assigneeId' },
      });
    }
  }

  const { isSubmitting, errors } = form.formState;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Pencil aria-hidden />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit task</DialogTitle>
          <DialogDescription>Change the status from the task page or the board.</DialogDescription>
        </DialogHeader>
        <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
          <FieldGroup>
            <FormAlert message={errors.root?.message} />
            <TaskFields control={form.control} assignees={assignees} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
                Save changes
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
