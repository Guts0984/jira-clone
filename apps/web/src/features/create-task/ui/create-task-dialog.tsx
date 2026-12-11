'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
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
import { Button } from '@/ui/button';
import { FormDialog } from '@/ui/form-dialog';

export function CreateTaskDialog({ projectId }: { projectId: string }) {
  const queryClient = useQueryClient();
  const { data: members } = useQuery(membersQueryOptions(projectId));

  async function create(values: TaskValues) {
    const task = unwrap(
      await apiClient.POST('/api/v1/projects/{projectId}/tasks', {
        params: { path: { projectId } },
        body: toCreateBody(values),
      }),
    );
    await queryClient.invalidateQueries({ queryKey: taskKeys.all(projectId) });
    toast.success(`Task “${task.title}” created.`);
  }

  return (
    <FormDialog
      trigger={
        <Button>
          <Plus aria-hidden />
          New task
        </Button>
      }
      title="New task"
      description="It starts in To Do."
      className="sm:max-w-xl"
      schema={taskSchema}
      defaultValues={EMPTY_TASK}
      onSubmit={create}
      errors={{ fieldCodes: { ASSIGNEE_NOT_MEMBER: 'assigneeId' } }}
      submitLabel="Create task"
    >
      {(form) => (
        <TaskFields
          control={form.control}
          assignees={(members?.items ?? []).map((member) => ({
            value: member.userId,
            label: member.displayName,
          }))}
        />
      )}
    </FormDialog>
  );
}
