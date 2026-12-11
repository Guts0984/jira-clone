import type { Page, PageRequest } from '../../../../platform/application/page.js';
import type { TaskListFilter, TaskSummaryView } from '../ports/out/task-queries.js';
import { authorize } from './authorize.js';
import type { TaskDeps } from './task-use-case.js';

export type ListTasksQuery = PageRequest & TaskListFilter & { actorId: string; projectId: string };

export class ListTasks {
  constructor(private readonly deps: TaskDeps) {}

  execute(query: ListTasksQuery): Promise<Page<TaskSummaryView>> {
    const { actorId, projectId, page, limit, ...filter } = query;
    return this.deps.unitOfWork.run(async () => {
      await authorize(this.deps.access, projectId, actorId, 'view');
      return this.deps.queries.list(projectId, filter, { page, limit });
    });
  }
}
