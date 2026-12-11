'use client';

import {
  type Announcements,
  type DataRef,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { useId, useState } from 'react';
import { toast } from 'sonner';
import {
  canMoveTo,
  STATUS_LABELS,
  STATUSES,
  type TaskStatus,
  type TaskSummary,
} from '@/entities/task/model/task';
import type { TaskFilter } from '@/entities/task/model/task-filter';
import { TaskCard } from '@/entities/task/ui/task-card';
import { useChangeTaskStatus } from '@/features/change-task-status/model/use-change-task-status';
import { BoardColumn } from './board-column';

const taskOf = (data: DataRef) => data.current?.task as TaskSummary | undefined;

const announcements: Announcements = {
  onDragStart: ({ active }) => `Picked up task ${taskOf(active.data)?.title ?? ''}.`,
  onDragOver: ({ over }) =>
    over ? `Over ${STATUS_LABELS[over.id as TaskStatus]}.` : 'Not over a column.',
  onDragEnd: ({ over }) =>
    over ? `Dropped in ${STATUS_LABELS[over.id as TaskStatus]}.` : 'Dropped. Nothing changed.',
  onDragCancel: () => 'Dragging was cancelled. Nothing changed.',
};

export function TaskBoard({
  projectId,
  filter,
  canEdit,
}: {
  projectId: string;
  filter: TaskFilter;
  canEdit: boolean;
}) {
  const [dragged, setDragged] = useState<TaskSummary | null>(null);
  const changeStatus = useChangeTaskStatus(projectId);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  function onDragEnd({ active, over }: DragEndEvent) {
    setDragged(null);
    const task = taskOf(active.data);
    const status = over?.id as TaskStatus | undefined;
    if (!task || !status || status === task.status) {
      return;
    }
    if (!canMoveTo(task.status, status)) {
      toast.error(
        `A task can't go from ${STATUS_LABELS[task.status]} to ${STATUS_LABELS[status]}.`,
      );
      return;
    }
    changeStatus.mutate({ task, status });
  }

  return (
    <DndContext
      id={useId()}
      sensors={sensors}
      accessibility={{ announcements }}
      onDragStart={({ active }) => setDragged(taskOf(active.data) ?? null)}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragged(null)}
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STATUSES.map((status) => (
          <BoardColumn
            key={status}
            projectId={projectId}
            status={status}
            filter={filter}
            canEdit={canEdit}
          />
        ))}
      </div>
      <DragOverlay>
        {dragged && <TaskCard task={dragged} className="rotate-2 cursor-grabbing shadow-lg" />}
      </DragOverlay>
    </DndContext>
  );
}
