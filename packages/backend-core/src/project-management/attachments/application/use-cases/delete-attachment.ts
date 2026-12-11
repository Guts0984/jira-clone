import { ProjectPermissions } from '../../../projects/application/index.js';
import { AttachmentNotFound } from '../../domain/errors.js';
import { type AttachmentDeps, type AttachmentRef, authorizeOnTask } from './attachment-deps.js';

export class DeleteAttachment {
  constructor(private readonly deps: AttachmentDeps) {}

  async execute(command: AttachmentRef): Promise<void> {
    const { unitOfWork, attachments, storage, clock } = this.deps;
    const storageKey = await unitOfWork.run(async () => {
      const access = await authorizeOnTask(this.deps, command, 'comment-and-attach');
      const attachment = await attachments.findById(
        command.projectId,
        command.taskId,
        command.attachmentId,
      );
      if (attachment === null) {
        throw new AttachmentNotFound();
      }
      attachment.delete(
        command.actorId,
        ProjectPermissions.can(access.role, 'delete-any-attachment'),
        clock.now(),
      );
      await attachments.remove(attachment);
      return attachment.storageKey;
    });
    await storage.delete(storageKey).catch(() => undefined);
  }
}
