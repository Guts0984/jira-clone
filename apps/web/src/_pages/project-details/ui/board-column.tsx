'use client';

import { useDndContext, useDroppable } from '@dnd-kit/core';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { taskListQueryOptions } from '@/entities/task/api/task-queries';
import {
  canMoveTo,
  STATUS_LABELS,
  type TaskStatus,
  type TaskSummary,
} from '@/entities/task/model/task';
import { type TaskFilter, toListQuery } from '@/entities/task/model/task-filter';
import { StatusDot } from '@/entities/task/ui/status-dot';
import { Skeleton } from '@/ui/skeleton';
import { DraggableTaskCard } from './draggable-task-card';

export function BoardColumn({
  projectId,
  status,
  filter,
  canEdit,
}: {
  projectId: string;
  status: TaskStatus;
  filter: TaskFilter;
  canEdit: boolean;
}) {
  const { data, error, isPending } = useQuery(
    taskListQueryOptions(projectId, toListQuery(filter, status)),
  );
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const dragged = useDndContext().active?.data.current?.task as TaskSummary | undefined;
  const allowed = dragged !== undefined && canMoveTo(dragged.status, status);

  return (
    <section
      ref={setNodeRef}
      aria-label={STATUS_LABELS[status]}
      className={cn(
        'flex max-h-[70vh] min-w-0 flex-col rounded-xl bg-muted/50 ring-2 ring-transparent transition-colors',
        allowed && 'bg-primary/5 ring-primary/30',
        isOver && allowed && 'ring-primary',
        isOver && dragged && !allowed && dragged.status !== status && 'ring-destructive/50',
      )}
    >
      <header className="flex items-center gap-2 px-3 pt-3 pb-2">
        <StatusDot status={status} />
        <h2 className="text-sm font-semibold">{STATUS_LABELS[status]}</h2>
        <span className="ml-auto rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground tabular-nums">
          {data?.total ?? '–'}
        </span>
      </header>
      <div className="flex-1 space-y-2 overflow-y-auto px-2 pb-2">
        {isPending &&
          Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}
        {error && <p className="px-1 py-4 text-sm text-destructive">Could not load tasks.</p>}
        {data?.items.map((task) => (
          <DraggableTaskCard key={task.id} projectId={projectId} task={task} disabled={!canEdit} />
        ))}
        {data && data.items.length === 0 && (
          <p className="rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
            No tasks
          </p>
        )}
        {data && data.total > data.items.length && (
          <p className="px-1 py-2 text-center text-xs text-muted-foreground">
            +{data.total - data.items.length} more — use the list view to see all
          </p>
        )}
      </div>
    </section>
  );
}
