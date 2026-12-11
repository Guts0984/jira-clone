import { STATUSES } from '@/entities/task/model/task';
import type { TaskFilter } from '@/entities/task/model/task-filter';
import { BoardColumn } from './board-column';

export function TaskBoard({ projectId, filter }: { projectId: string; filter: TaskFilter }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {STATUSES.map((status) => (
        <BoardColumn key={status} projectId={projectId} status={status} filter={filter} />
      ))}
    </div>
  );
}
