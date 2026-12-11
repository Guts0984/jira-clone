'use client';

import { useTaskFilter } from '../model/use-task-filter';
import { TaskBoard } from './task-board';
import { TaskList } from './task-list';
import { TaskToolbar } from './task-toolbar';

export function TasksSection({ projectId, canEdit }: { projectId: string; canEdit: boolean }) {
  const { filter, update } = useTaskFilter();
  return (
    <section aria-label="Tasks" className="space-y-4">
      <TaskToolbar projectId={projectId} filter={filter} update={update} canEdit={canEdit} />
      {filter.view === 'board' ? (
        <TaskBoard projectId={projectId} filter={filter} canEdit={canEdit} />
      ) : (
        <TaskList projectId={projectId} filter={filter} update={update} />
      )}
    </section>
  );
}
