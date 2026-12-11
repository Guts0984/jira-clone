'use client';

import type { Control } from 'react-hook-form';
import { SelectField } from '@/ui/select-field';
import { TextField } from '@/ui/text-field';
import { PRIORITIES, PRIORITY_LABELS } from '../model/task';
import { type TaskValues, UNASSIGNED } from '../model/task-schema';

export function TaskFields({
  control,
  assignees,
}: {
  control: Control<TaskValues>;
  assignees: { value: string; label: string }[];
}) {
  return (
    <>
      <TextField control={control} name="title" label="Title" autoComplete="off" />
      <TextField
        control={control}
        name="description"
        label="Description"
        description="Optional. What needs to be done?"
        multiline
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField
          control={control}
          name="priority"
          label="Priority"
          options={PRIORITIES.map((priority) => ({
            value: priority,
            label: PRIORITY_LABELS[priority],
          }))}
        />
        <SelectField
          control={control}
          name="assigneeId"
          label="Assignee"
          options={[{ value: UNASSIGNED, label: 'Unassigned' }, ...assignees]}
        />
        <TextField control={control} name="dueDate" label="Due date" type="date" />
      </div>
    </>
  );
}
