import { VersionConflict } from '../../../platform/domain/version-conflict.js';
import { TypeOrmRepository } from '../../../platform/infrastructure/persistence/typeorm-repository.js';
import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';
import type { AttachmentRepository } from '../application/ports/out/attachment-repository.js';
import { Attachment } from '../domain/attachment.js';
import type { AttachmentContentType } from '../domain/file-type.js';

type AttachmentRow = {
  id: string;
  project_id: string;
  task_id: string;
  uploader_id: string;
  file_name: string;
  content_type: AttachmentContentType;
  size_bytes: number;
  storage_key: string;
  version: number;
};

export class TypeOrmAttachmentRepository extends TypeOrmRepository implements AttachmentRepository {
  constructor(unitOfWork: TypeOrmUnitOfWork) {
    super(unitOfWork);
  }

  async add(attachment: Attachment): Promise<void> {
    await this.saveAggregate(attachment, async (manager) => {
      await manager.query(
        `INSERT INTO attachments
           (id, project_id, task_id, uploader_id, file_name, content_type, size_bytes, storage_key, version)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          attachment.id,
          attachment.projectId,
          attachment.taskId,
          attachment.uploaderId,
          attachment.fileName,
          attachment.contentType,
          attachment.sizeBytes,
          attachment.storageKey,
          attachment.version,
        ],
      );
    });
  }

  async findById(
    projectId: string,
    taskId: string,
    attachmentId: string,
  ): Promise<Attachment | null> {
    const [row] = await this.manager().query<AttachmentRow[]>(
      `SELECT id, project_id, task_id, uploader_id, file_name, content_type, size_bytes, storage_key, version
       FROM attachments WHERE project_id = $1 AND task_id = $2 AND id = $3`,
      [projectId, taskId, attachmentId],
    );
    if (row === undefined) {
      return null;
    }
    return Attachment.restore(
      {
        id: row.id,
        projectId: row.project_id,
        taskId: row.task_id,
        uploaderId: row.uploader_id,
        fileName: row.file_name,
        contentType: row.content_type,
        sizeBytes: row.size_bytes,
        storageKey: row.storage_key,
      },
      row.version,
    );
  }

  async remove(attachment: Attachment): Promise<void> {
    await this.saveAggregate(attachment, async (manager) => {
      const [, deleted] = await manager.query<[unknown, number]>(
        `DELETE FROM attachments WHERE id = $1 AND version = $2`,
        [attachment.id, attachment.version],
      );
      if (deleted === 0) {
        throw new VersionConflict();
      }
    });
  }
}
