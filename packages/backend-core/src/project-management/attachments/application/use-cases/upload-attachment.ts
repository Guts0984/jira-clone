import { randomUUID } from 'node:crypto';
import { Attachment } from '../../domain/attachment.js';
import type { AttachmentView } from '../ports/out/attachment-queries.js';
import { type AttachmentDeps, authorizeOnTask } from './attachment-deps.js';

export type UploadAttachmentCommand = {
  actorId: string;
  projectId: string;
  taskId: string;
  fileName: string;
  content: Uint8Array;
};

export class UploadAttachment {
  constructor(private readonly deps: AttachmentDeps) {}

  async execute(command: UploadAttachmentCommand): Promise<AttachmentView> {
    const { unitOfWork, attachments, queries, storage, clock } = this.deps;
    const file = Attachment.inspect(command.fileName, command.content);
    await unitOfWork.run(() => authorizeOnTask(this.deps, command, 'comment-and-attach'));
    const storageKey = await storage.put(command.content);
    try {
      return await unitOfWork.run(async () => {
        await authorizeOnTask(this.deps, command, 'comment-and-attach');
        const attachment = Attachment.create({
          id: randomUUID(),
          projectId: command.projectId,
          taskId: command.taskId,
          uploaderId: command.actorId,
          file,
          storageKey,
          now: clock.now(),
        });
        await attachments.add(attachment);
        return (await queries.findById(command.projectId, attachment.id))!;
      });
    } catch (error) {
      await storage.delete(storageKey);
      throw error;
    }
  }
}
