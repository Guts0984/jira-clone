'use client';

import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, SearchX } from 'lucide-react';
import { routes } from '@/config/routes';
import { taskListQueryOptions } from '@/entities/task/api/task-queries';
import { TASK_PAGE_SIZE, type TaskFilter, toListQuery } from '@/entities/task/model/task-filter';
import { TaskRow } from '@/entities/task/ui/task-row';
import { Button } from '@/ui/button';
import { Card } from '@/ui/card';
import { Skeleton } from '@/ui/skeleton';

export function TaskList({
  projectId,
  filter,
  update,
}: {
  projectId: string;
  filter: TaskFilter;
  update: (change: Partial<TaskFilter>) => void;
}) {
  const { data, error, isPending } = useQuery(taskListQueryOptions(projectId, toListQuery(filter)));

  if (isPending) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-12 rounded-lg" />
        ))}
      </div>
    );
  }
  if (error) {
    return <p className="text-sm text-destructive">Could not load tasks.</p>;
  }
  if (data.items.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-2 border-dashed py-14 text-center shadow-none">
        <SearchX className="size-6 text-muted-foreground" aria-hidden />
        <p className="font-medium">No tasks match</p>
        <p className="text-sm text-muted-foreground">Try another search or clear the filters.</p>
      </Card>
    );
  }

  const pages = Math.max(1, Math.ceil(data.total / TASK_PAGE_SIZE));
  return (
    <div className="space-y-4">
      <Card className="gap-0 overflow-hidden py-0">
        <div className="hidden grid-cols-[minmax(0,1fr)_8rem_7rem_6rem_10rem] gap-x-4 border-b bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground sm:grid">
          <span>Title</span>
          <span>Status</span>
          <span>Priority</span>
          <span>Due</span>
          <span>Assignee</span>
        </div>
        <ul className="divide-y">
          {data.items.map((task) => (
            <TaskRow key={task.id} task={task} href={routes.task(projectId, task.id)} />
          ))}
        </ul>
      </Card>
      <nav aria-label="Pages" className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Page {filter.page} of {pages} · {data.total} tasks
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={filter.page <= 1}
            onClick={() => update({ page: filter.page - 1 })}
          >
            <ChevronLeft aria-hidden />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={filter.page >= pages}
            onClick={() => update({ page: filter.page + 1 })}
          >
            Next
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </nav>
    </div>
  );
}
