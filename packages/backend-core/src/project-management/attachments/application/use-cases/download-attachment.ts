import type { Readable } from 'node:stream';
import { AttachmentNotFound } from '../../domain/errors.js';
import type { AttachmentContentType } from '../../domain/file-type.js';
import { type AttachmentDeps, type AttachmentRef, authorizeOnTask } from './attachment-deps.js';

export type AttachmentDownload = {
  fileName: string;
  contentType: AttachmentContentType;
  sizeBytes: number;
  content: Readable;
};

export class DownloadAttachment {
  constructor(private readonly deps: AttachmentDeps) {}

  async execute(query: AttachmentRef): Promise<AttachmentDownload> {
    const attachment = await this.deps.unitOfWork.run(async () => {
      await authorizeOnTask(this.deps, query, 'view');
      return this.deps.attachments.findById(query.projectId, query.taskId, query.attachmentId);
    });
    if (attachment === null) {
      throw new AttachmentNotFound();
    }
    return {
      fileName: attachment.fileName,
      contentType: attachment.contentType,
      sizeBytes: attachment.sizeBytes,
      content: this.deps.storage.get(attachment.storageKey),
    };
  }
}
