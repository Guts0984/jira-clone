import type { Attachment } from '../../../domain/attachment.js';

export interface AttachmentRepository {
  add(attachment: Attachment): Promise<void>;
  findById(projectId: string, taskId: string, attachmentId: string): Promise<Attachment | null>;
  remove(attachment: Attachment): Promise<void>;
}

export const ATTACHMENT_REPOSITORY = Symbol('ATTACHMENT_REPOSITORY');
