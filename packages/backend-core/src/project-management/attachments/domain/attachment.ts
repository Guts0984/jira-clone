import { AggregateRoot } from '../../../platform/domain/aggregate-root.js';
import {
  AttachmentDeleteNotAllowed,
  FileTooLarge,
  FileTypeNotAllowed,
  InvalidFileName,
} from './errors.js';
import { AttachmentDeleted, AttachmentUploaded } from './events.js';
import { sanitizeFileName } from './file-name.js';
import { type AttachmentContentType, detectContentType, extensionMatches } from './file-type.js';

export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

export type AttachmentFile = {
  fileName: string;
  contentType: AttachmentContentType;
  sizeBytes: number;
};

type AttachmentState = AttachmentFile & {
  id: string;
  projectId: string;
  taskId: string;
  uploaderId: string;
  storageKey: string;
};

export class Attachment extends AggregateRoot {
  private constructor(
    private readonly state: AttachmentState,
    version: number,
  ) {
    super(state.id, version);
  }

  static inspect(rawFileName: string, content: Uint8Array): AttachmentFile {
    if (content.byteLength < 1 || content.byteLength > ATTACHMENT_MAX_BYTES) {
      throw new FileTooLarge(ATTACHMENT_MAX_BYTES);
    }
    const fileName = sanitizeFileName(rawFileName);
    if (fileName === '') {
      throw new InvalidFileName();
    }
    const contentType = detectContentType(content);
    if (contentType === null || !extensionMatches(fileName, contentType)) {
      throw new FileTypeNotAllowed();
    }
    return { fileName, contentType, sizeBytes: content.byteLength };
  }

  static create(props: {
    id: string;
    projectId: string;
    taskId: string;
    uploaderId: string;
    file: AttachmentFile;
    storageKey: string;
    now: Date;
  }): Attachment {
    const attachment = new Attachment(
      {
        id: props.id,
        projectId: props.projectId,
        taskId: props.taskId,
        uploaderId: props.uploaderId,
        storageKey: props.storageKey,
        ...props.file,
      },
      1,
    );
    attachment.recordEvent(
      new AttachmentUploaded(attachment.ids, props.uploaderId, props.now, {
        taskId: props.taskId,
        fileName: props.file.fileName,
      }),
    );
    return attachment;
  }

  static restore(state: AttachmentState, version: number): Attachment {
    return new Attachment(state, version);
  }

  get projectId(): string {
    return this.state.projectId;
  }
  get taskId(): string {
    return this.state.taskId;
  }
  get uploaderId(): string {
    return this.state.uploaderId;
  }
  get fileName(): string {
    return this.state.fileName;
  }
  get contentType(): AttachmentContentType {
    return this.state.contentType;
  }
  get sizeBytes(): number {
    return this.state.sizeBytes;
  }
  get storageKey(): string {
    return this.state.storageKey;
  }

  delete(actorId: string, canDeleteAny: boolean, now: Date): void {
    if (actorId !== this.state.uploaderId && !canDeleteAny) {
      throw new AttachmentDeleteNotAllowed();
    }
    this.recordEvent(
      new AttachmentDeleted(this.ids, actorId, now, {
        taskId: this.state.taskId,
        fileName: this.state.fileName,
      }),
    );
  }

  private get ids(): { attachmentId: string; projectId: string } {
    return { attachmentId: this.id, projectId: this.state.projectId };
  }
}
