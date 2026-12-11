'use client';

import { useTaskFilter } from '../model/use-task-filter';
import { TaskBoard } from './task-board';
import { TaskList } from './task-list';
import { TaskToolbar } from './task-toolbar';

export function TasksSection({ projectId }: { projectId: string }) {
  const { filter, update } = useTaskFilter();
  return (
    <section aria-label="Tasks" className="space-y-4">
      <TaskToolbar projectId={projectId} filter={filter} update={update} />
      {filter.view === 'board' ? (
        <TaskBoard projectId={projectId} filter={filter} />
      ) : (
        <TaskList projectId={projectId} filter={filter} update={update} />
      )}
    </section>
  );
}
