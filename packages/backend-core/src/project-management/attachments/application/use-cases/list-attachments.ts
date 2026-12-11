import type { AttachmentView } from '../ports/out/attachment-queries.js';
import { type AttachmentDeps, authorizeOnTask } from './attachment-deps.js';

export class ListAttachments {
  constructor(private readonly deps: AttachmentDeps) {}

  execute(query: {
    actorId: string;
    projectId: string;
    taskId: string;
  }): Promise<AttachmentView[]> {
    return this.deps.unitOfWork.run(async () => {
      await authorizeOnTask(this.deps, query, 'view');
      return this.deps.queries.list(query.projectId, query.taskId);
    });
  }
}
