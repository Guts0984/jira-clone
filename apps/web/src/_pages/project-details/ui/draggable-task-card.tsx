'use client';

import { useDraggable } from '@dnd-kit/core';
import { cn } from 'cn';
import { routes } from '@/config/routes';
import type { TaskSummary } from '@/entities/task/model/task';
import { TaskCard } from '@/entities/task/ui/task-card';

export function DraggableTaskCard({
  projectId,
  task,
  disabled,
}: {
  projectId: string;
  task: TaskSummary;
  disabled: boolean;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({
    id: task.id,
    data: { task },
    disabled,
  });
  return (
    <div
      ref={(node) => {
        setNodeRef(node);
        setActivatorNodeRef(node);
      }}
      {...attributes}
      {...listeners}
      aria-roledescription="draggable task"
      aria-label={task.title}
      className={cn(
        'rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring',
        !disabled && 'cursor-grab touch-none',
        isDragging && 'opacity-40',
      )}
    >
      <TaskCard task={task} href={routes.task(projectId, task.id)} />
    </div>
  );
}
