import { randomUUID } from 'node:crypto';
import type { Clock } from '../../../../platform/application/clock.js';
import type { FileStorage } from '../../../../platform/application/file-storage.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import { DomainError } from '../../../../platform/domain/domain-error.js';
import { ProjectPermissions } from '../../../../project-management/projects/application/index.js';
import {
  addImportedTask,
  type ImportedTask,
  type ProjectAccess,
  readImportedTask,
  type TaskRepository,
} from '../../../../project-management/tasks/application/index.js';
import type { Import } from '../../domain/import.js';
import { IMPORT_BATCH_SIZE, readImportRow } from '../../domain/import-file.js';
import type { CsvReader } from '../ports/out/csv-reader.js';
import type { ImportRepository } from '../ports/out/import-repository.js';

export type ProcessImportDeps = {
  unitOfWork: UnitOfWork;
  imports: ImportRepository;
  tasks: TaskRepository;
  access: ProjectAccess;
  storage: FileStorage;
  csv: CsvReader;
  clock: Clock;
  batchSize?: number;
};

type CheckedRow = { rowNumber: number; task: ImportedTask | null; error: string | null };

export const IMPORT_FAILURE = {
  rightsLost: 'The requester is no longer an Owner or Admin of the project',
  archived: 'The project was archived',
  unreadable: 'The import file could not be read',
  retriesExhausted: 'Stopped after repeated errors',
} as const;

export class ProcessImport {
  constructor(private readonly deps: ProcessImportDeps) {}

  async execute(importId: string): Promise<void> {
    const found = await this.deps.unitOfWork.run(() => this.deps.imports.findForUpdate(importId));
    if (found === null || found.isFinished) {
      return;
    }
    const rows = await this.readRows(found.storageKey);
    if (rows === null) {
      await this.fail(importId, IMPORT_FAILURE.unreadable);
      return;
    }
    let finished = false;
    while (!finished) {
      finished = await this.processBatch(importId, rows);
    }
  }

  async fail(importId: string, reason: string): Promise<void> {
    await this.deps.unitOfWork.run(async () => {
      const current = await this.deps.imports.findForUpdate(importId);
      if (current === null || current.isFinished) {
        return;
      }
      current.fail(reason, this.deps.clock.now());
      await this.deps.imports.save(current);
    });
  }

  private async readRows(storageKey: string): Promise<string[][] | null> {
    try {
      const chunks = (await this.deps.storage.get(storageKey).toArray()) as Buffer[];
      return this.deps.csv.read(Buffer.concat(chunks)).slice(1);
    } catch {
      return null;
    }
  }

  private processBatch(importId: string, rows: string[][]): Promise<boolean> {
    const { unitOfWork, imports, tasks, clock } = this.deps;
    return unitOfWork.run(async () => {
      const current = await imports.findForUpdate(importId);
      if (current === null || current.isFinished) {
        return true;
      }
      const now = clock.now();
      current.start(now);
      const lost = await this.lostRights(current);
      if (lost !== null) {
        current.fail(lost, now);
        await imports.save(current);
        return true;
      }
      const first = current.nextRowNumber;
      const batch = rows.slice(first - 1, first - 1 + (this.deps.batchSize ?? IMPORT_BATCH_SIZE));
      const checked = batch.map((cells, index) => check(first + index, cells));
      const withIds = checked.map((row) => ({ ...row, taskId: row.task ? randomUUID() : null }));
      const claimed = new Set(
        await imports.recordRows(
          importId,
          withIds.map(({ rowNumber, taskId, error }) => ({ rowNumber, taskId, error })),
        ),
      );
      let succeeded = 0;
      let failed = 0;
      for (const row of withIds) {
        if (!claimed.has(row.rowNumber)) {
          continue;
        }
        if (row.task === null || row.taskId === null) {
          failed += 1;
          continue;
        }
        await addImportedTask(tasks, {
          id: row.taskId,
          projectId: current.projectId,
          importId,
          actorId: current.requesterId,
          task: row.task,
          now,
        });
        succeeded += 1;
      }
      current.recordBatch({ succeeded, failed, nextRowNumber: first + batch.length }, now);
      if (current.nextRowNumber > current.totalRows) {
        current.complete(now);
      }
      await imports.save(current);
      return current.isFinished;
    });
  }

  private async lostRights(current: Import): Promise<string | null> {
    const access = await this.deps.access.findForShare(current.projectId, current.requesterId);
    if (access === null || !ProjectPermissions.can(access.role, 'import')) {
      return IMPORT_FAILURE.rightsLost;
    }
    return access.archived ? IMPORT_FAILURE.archived : null;
  }
}

function check(rowNumber: number, cells: string[]): CheckedRow {
  try {
    return { rowNumber, task: readImportedTask(readImportRow(cells)), error: null };
  } catch (error) {
    if (error instanceof DomainError) {
      return { rowNumber, task: null, error: error.message };
    }
    throw error;
  }
}
