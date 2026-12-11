import type { TaskSummary } from '../model/task';
import { DueDate } from './due-date';
import { PriorityBadge } from './priority-badge';
import { TaskAssignee } from './task-assignee';

export function TaskCard({ task }: { task: TaskSummary }) {
  return (
    <article className="space-y-3 rounded-lg border bg-card p-3 shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm">
      <h3 className="line-clamp-2 text-sm leading-snug font-medium">{task.title}</h3>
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
