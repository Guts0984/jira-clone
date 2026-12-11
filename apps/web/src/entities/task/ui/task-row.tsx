import Link from 'next/link';
import { STATUS_LABELS, type TaskSummary } from '../model/task';
import { DueDate } from './due-date';
import { PriorityBadge } from './priority-badge';
import { StatusDot } from './status-dot';
import { TaskAssignee } from './task-assignee';

export function TaskRow({ task, href }: { task: TaskSummary; href: string }) {
  return (
    <li className="relative grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 transition-colors hover:bg-muted/50 sm:grid-cols-[minmax(0,1fr)_8rem_7rem_6rem_10rem]">
      <Link
        href={href}
        className="min-w-0 truncate text-sm font-medium outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
      >
        {task.title}
      </Link>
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
