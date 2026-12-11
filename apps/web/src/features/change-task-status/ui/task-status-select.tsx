'use client';

import { NEXT_STATUSES, STATUS_LABELS, type TaskSummary } from '@/entities/task/model/task';
import { StatusDot } from '@/entities/task/ui/status-dot';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/ui/select';
import { useChangeTaskStatus } from '../model/use-change-task-status';

export function TaskStatusSelect({
  projectId,
  task,
  disabled = false,
}: {
  projectId: string;
  task: TaskSummary;
  disabled?: boolean;
}) {
  const changeStatus = useChangeTaskStatus(projectId);
  return (
    <Select
      value={task.status}
      disabled={disabled}
      onValueChange={(status) =>
        changeStatus.mutate({ task, status: status as TaskSummary['status'] })
      }
    >
      <SelectTrigger aria-label="Status" className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {[task.status, ...NEXT_STATUSES[task.status]].map((status) => (
          <SelectItem key={status} value={status}>
            <StatusDot status={status} />
            {STATUS_LABELS[status]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
