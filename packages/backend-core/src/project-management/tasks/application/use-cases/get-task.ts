import { TaskNotFound } from '../../domain/errors.js';
import type { TaskView } from '../ports/out/task-queries.js';
import { authorize } from './authorize.js';
import type { TaskDeps } from './task-use-case.js';

export class GetTask {
  constructor(private readonly deps: TaskDeps) {}

  execute(query: { actorId: string; projectId: string; taskId: string }): Promise<TaskView> {
    return this.deps.unitOfWork.run(async () => {
      await authorize(this.deps.access, query.projectId, query.actorId, 'view');
      const view = await this.deps.queries.findById(query.projectId, query.taskId);
      if (view === null) {
        throw new TaskNotFound();
      }
      return view;
    });
  }
}
