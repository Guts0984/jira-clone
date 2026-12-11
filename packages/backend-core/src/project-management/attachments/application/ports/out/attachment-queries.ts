import type { AttachmentContentType } from '../../../domain/file-type.js';

export type AttachmentView = {
  id: string;
  taskId: string;
  fileName: string;
  contentType: AttachmentContentType;
  sizeBytes: number;
  uploader: { userId: string; displayName: string };
  createdAt: Date;
};

export interface AttachmentQueries {
  taskExists(projectId: string, taskId: string): Promise<boolean>;
  list(projectId: string, taskId: string): Promise<AttachmentView[]>;
  findById(projectId: string, attachmentId: string): Promise<AttachmentView | null>;
}

export const ATTACHMENT_QUERIES = Symbol('ATTACHMENT_QUERIES');
