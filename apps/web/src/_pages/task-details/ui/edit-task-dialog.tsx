'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError, unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { membersQueryOptions } from '@/entities/member/api/member-queries';
import { taskKeys } from '@/entities/task/api/task-queries';
import type { Task } from '@/entities/task/model/task';
import {
  EMPTY_TASK,
  type TaskValues,
  taskSchema,
  toEditBody,
  toTaskValues,
} from '@/entities/task/model/task-schema';
import { TaskFields } from '@/entities/task/ui/task-fields';
import { Button } from '@/ui/button';
import { FormDialog } from '@/ui/form-dialog';

export function EditTaskDialog({ projectId, task }: { projectId: string; task: Task }) {
  const queryClient = useQueryClient();
  const { data: members } = useQuery(membersQueryOptions(projectId));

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

  async function save(values: TaskValues) {
    const updated = unwrap(
      await apiClient.PATCH('/api/v1/projects/{projectId}/tasks/{taskId}', {
        params: { path: { projectId, taskId: task.id } },
        body: toEditBody(task, values),
      }),
    );
    queryClient.setQueryData(taskKeys.detail(projectId, task.id), updated);
    await queryClient.invalidateQueries({ queryKey: taskKeys.all(projectId) });
    toast.success('Task saved.');
  }

  async function reloadOnConflict(error: unknown) {
    if (error instanceof ApiError && error.code === 'VERSION_CONFLICT') {
      await queryClient.invalidateQueries({ queryKey: taskKeys.detail(projectId, task.id) });
    }
  }

  return (
    <FormDialog
      trigger={
        <Button variant="outline">
          <Pencil aria-hidden />
          Edit
        </Button>
      }
      title="Edit task"
      description="Change the status from the task page or the board."
      className="sm:max-w-xl"
      schema={taskSchema}
      defaultValues={EMPTY_TASK}
      values={toTaskValues(task)}
      onSubmit={save}
      onError={reloadOnConflict}
      errors={{
        messages: {
          VERSION_CONFLICT:
            'Someone changed this task meanwhile. We loaded the latest version: check it and save again.',
        },
        fieldCodes: { ASSIGNEE_NOT_MEMBER: 'assigneeId' },
      }}
      submitLabel="Save changes"
    >
      {(form) => <TaskFields control={form.control} assignees={assignees} />}
    </FormDialog>
  );
}
