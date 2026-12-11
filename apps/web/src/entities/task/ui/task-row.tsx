import { STATUS_LABELS, type TaskSummary } from '../model/task';
import { DueDate } from './due-date';
import { PriorityBadge } from './priority-badge';
import { StatusDot } from './status-dot';
import { TaskAssignee } from './task-assignee';

export function TaskRow({ task }: { task: TaskSummary }) {
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 transition-colors hover:bg-muted/50 sm:grid-cols-[minmax(0,1fr)_8rem_7rem_6rem_10rem]">
      <span className="min-w-0 truncate text-sm font-medium">{task.title}</span>
      <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
        <StatusDot status={task.status} />
        {STATUS_LABELS[task.status]}
      </span>
      <span>
        <PriorityBadge priority={task.priority} />
      </span>
      <span className="text-xs text-muted-foreground">
        <DueDate dueDate={task.dueDate} status={task.status} />
      </span>
      <TaskAssignee assignee={task.assignee} showName />
    </li>
  );
}
