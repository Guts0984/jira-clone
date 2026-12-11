import { VersionConflict } from '../../../platform/domain/version-conflict.js';
import { TypeOrmRepository } from '../../../platform/infrastructure/persistence/typeorm-repository.js';
import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';
import type {
  ImportRepository,
  ImportRowRecord,
} from '../application/ports/out/import-repository.js';
import { Import, type ImportStatus } from '../domain/import.js';

type ImportRow = {
  id: string;
  project_id: string;
  requester_id: string;
  status: ImportStatus;
  file_name: string;
  storage_key: string;
  total_rows: number;
  succeeded: number;
  failed: number;
  next_row_number: number;
  failure_reason: string | null;
  started_at: Date | null;
  finished_at: Date | null;
  version: number;
};

export class TypeOrmImportRepository extends TypeOrmRepository implements ImportRepository {
  constructor(unitOfWork: TypeOrmUnitOfWork) {
    super(unitOfWork);
  }

  async add(created: Import): Promise<void> {
    await this.saveAggregate(created, async (manager) => {
      await manager.query(
        `INSERT INTO imports (id, project_id, requester_id, status, file_name, storage_key, total_rows, version)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          created.id,
          created.projectId,
          created.requesterId,
          created.status,
          created.fileName,
          created.storageKey,
          created.totalRows,
          created.version,
        ],
      );
    });
  }

  async findForUpdate(importId: string): Promise<Import | null> {
    const [row] = await this.manager().query<ImportRow[]>(
      `SELECT id, project_id, requester_id, status, file_name, storage_key, total_rows, succeeded, failed,
              next_row_number, failure_reason, started_at, finished_at, version
       FROM imports WHERE id = $1 FOR UPDATE`,
      [importId],
    );
    if (row === undefined) {
      return null;
    }
    return Import.restore(
      {
        id: row.id,
        projectId: row.project_id,
        requesterId: row.requester_id,
        status: row.status,
        fileName: row.file_name,
        storageKey: row.storage_key,
        totalRows: row.total_rows,
        succeeded: row.succeeded,
        failed: row.failed,
        nextRowNumber: row.next_row_number,
        failureReason: row.failure_reason,
        startedAt: row.started_at,
        finishedAt: row.finished_at,
      },
      row.version,
    );
  }

  async save(changed: Import): Promise<void> {
    await this.saveAggregate(changed, async (manager) => {
      const [, updated] = await manager.query<[unknown, number]>(
        `UPDATE imports
         SET status = $1, succeeded = $2, failed = $3, next_row_number = $4, failure_reason = $5,
             started_at = $6, finished_at = $7, version = version + 1, updated_at = now()
         WHERE id = $8 AND version = $9`,
        [
          changed.status,
          changed.succeeded,
          changed.failed,
          changed.nextRowNumber,
          changed.failureReason,
          changed.startedAt,
          changed.finishedAt,
          changed.id,
          changed.version,
        ],
      );
      if (updated === 0) {
        throw new VersionConflict();
      }
    });
    changed.markSaved();
  }

  async recordRows(importId: string, rows: ImportRowRecord[]): Promise<number[]> {
    if (rows.length === 0) {
      return [];
    }
    const inserted = await this.manager().query<{ row_number: number }[]>(
      `INSERT INTO import_rows (import_id, row_number, outcome, task_id, error)
       SELECT $1, r.row_number, CASE WHEN r.task_id IS NULL THEN 'FAILED' ELSE 'SUCCEEDED' END,
              r.task_id, r.error
       FROM unnest($2::int[], $3::uuid[], $4::text[]) AS r (row_number, task_id, error)
       ON CONFLICT (import_id, row_number) DO NOTHING
       RETURNING row_number`,
      [
        importId,
        rows.map((row) => row.rowNumber),
        rows.map((row) => row.taskId),
        rows.map((row) => row.error),
      ],
    );
    return inserted.map((row) => row.row_number);
  }
}
