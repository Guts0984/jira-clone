import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';
import type {
  AttachmentQueries,
  AttachmentView,
} from '../application/ports/out/attachment-queries.js';
import type { AttachmentContentType } from '../domain/file-type.js';

type ViewRow = {
  id: string;
  task_id: string;
  file_name: string;
  content_type: AttachmentContentType;
  size_bytes: number;
  uploader_id: string;
  uploader_name: string;
  created_at: Date;
};

const SELECT_VIEW = `
  SELECT a.id, a.task_id, a.file_name, a.content_type, a.size_bytes, a.created_at,
         a.uploader_id, u.display_name AS uploader_name
  FROM attachments a JOIN users u ON u.id = a.uploader_id`;

export class TypeOrmAttachmentQueries implements AttachmentQueries {
  constructor(private readonly unitOfWork: TypeOrmUnitOfWork) {}

  async taskExists(projectId: string, taskId: string): Promise<boolean> {
    const rows = await this.unitOfWork
      .manager()
      .query<unknown[]>(
        `SELECT 1 FROM tasks WHERE project_id = $1 AND id = $2 AND deleted_at IS NULL`,
        [projectId, taskId],
      );
    return rows.length > 0;
  }

  async list(projectId: string, taskId: string): Promise<AttachmentView[]> {
    const rows = await this.unitOfWork
      .manager()
      .query<ViewRow[]>(
        `${SELECT_VIEW} WHERE a.project_id = $1 AND a.task_id = $2 ORDER BY a.created_at DESC, a.id DESC`,
        [projectId, taskId],
      );
    return rows.map(toView);
  }

  async findById(projectId: string, attachmentId: string): Promise<AttachmentView | null> {
    const [row] = await this.unitOfWork
      .manager()
      .query<ViewRow[]>(`${SELECT_VIEW} WHERE a.project_id = $1 AND a.id = $2`, [
        projectId,
        attachmentId,
      ]);
    return row === undefined ? null : toView(row);
  }
}

function toView(row: ViewRow): AttachmentView {
  return {
    id: row.id,
    taskId: row.task_id,
    fileName: row.file_name,
    contentType: row.content_type,
    sizeBytes: row.size_bytes,
    uploader: { userId: row.uploader_id, displayName: row.uploader_name },
    createdAt: row.created_at,
  };
}
