import { cn } from 'cn';
import Link from 'next/link';
import type { TaskSummary } from '../model/task';
import { DueDate } from './due-date';
import { PriorityBadge } from './priority-badge';
import { TaskAssignee } from './task-assignee';

export function TaskCard({
  task,
  href,
  className,
}: {
  task: TaskSummary;
  href?: string;
  className?: string;
}) {
  return (
    <article
      className={cn(
        'relative space-y-3 rounded-lg border bg-card p-3 shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm',
        className,
      )}
    >
      <h3 className="line-clamp-2 text-sm leading-snug font-medium">
        {href ? (
          <Link
            href={href}
            className="outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {task.title}
          </Link>
        ) : (
          task.title
        )}
      </h3>
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <PriorityBadge priority={task.priority} />
          <DueDate dueDate={task.dueDate} status={task.status} />
        </div>
        <TaskAssignee assignee={task.assignee} />
      </div>
    </article>
  );
}
