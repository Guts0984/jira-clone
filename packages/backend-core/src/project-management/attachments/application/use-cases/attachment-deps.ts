import type { Clock } from '../../../../platform/application/clock.js';
import type { FileStorage } from '../../../../platform/application/file-storage.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import type { ProjectAction } from '../../../projects/application/index.js';
import {
  type Access,
  authorize,
  type ProjectAccess,
  TaskNotFound,
} from '../../../tasks/application/index.js';
import type { AttachmentQueries } from '../ports/out/attachment-queries.js';
import type { AttachmentRepository } from '../ports/out/attachment-repository.js';

export type AttachmentDeps = {
  unitOfWork: UnitOfWork;
  attachments: AttachmentRepository;
  queries: AttachmentQueries;
  access: ProjectAccess;
  storage: FileStorage;
  clock: Clock;
};

export type AttachmentRef = {
  actorId: string;
  projectId: string;
  taskId: string;
  attachmentId: string;
};

export async function authorizeOnTask(
  deps: AttachmentDeps,
  ref: { actorId: string; projectId: string; taskId: string },
  action: ProjectAction,
): Promise<Access> {
  const access = await authorize(deps.access, ref.projectId, ref.actorId, action);
  if (!(await deps.queries.taskExists(ref.projectId, ref.taskId))) {
    throw new TaskNotFound();
  }
  return access;
}
