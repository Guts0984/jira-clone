import type { PageRequest } from '../../../platform/application/page.js';
import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';
import type {
  ImportProgressView,
  ImportQueries,
  ImportReportRow,
} from '../application/ports/out/import-queries.js';
import type { ImportStatus } from '../domain/import.js';

type ImportRow = {
  id: string;
  status: ImportStatus;
  file_name: string;
  total_rows: number;
  succeeded: number;
  failed: number;
  failure_reason: string | null;
  created_at: Date;
  started_at: Date | null;
  finished_at: Date | null;
};

export class TypeOrmImportQueries implements ImportQueries {
  constructor(private readonly unitOfWork: TypeOrmUnitOfWork) {}

  async progress(
    projectId: string,
    importId: string,
    report: PageRequest,
  ): Promise<ImportProgressView | null> {
    const manager = this.unitOfWork.manager();
    const [row] = await manager.query<ImportRow[]>(
      `SELECT id, status, file_name, total_rows, succeeded, failed, failure_reason,
              created_at, started_at, finished_at
       FROM imports WHERE project_id = $1 AND id = $2`,
      [projectId, importId],
    );
    if (row === undefined) {
      return null;
    }
    const items = await manager.query<ImportReportRow[]>(
      `SELECT row_number AS "rowNumber", error AS reason
       FROM import_rows WHERE import_id = $1 AND outcome = 'FAILED'
       ORDER BY row_number LIMIT $2 OFFSET $3`,
      [importId, report.limit, (report.page - 1) * report.limit],
    );
    return {
      id: row.id,
      status: row.status,
      fileName: row.file_name,
      total: row.total_rows,
      processed: row.succeeded + row.failed,
      succeeded: row.succeeded,
      failed: row.failed,
      failureReason: row.failure_reason,
      report: { items, total: row.failed, page: report.page, limit: report.limit },
      createdAt: row.created_at,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
    };
  }
}
