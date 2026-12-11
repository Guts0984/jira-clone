import { randomUUID } from 'node:crypto';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { openTestDatabase, type TestDatabase } from '../../../../test-setup/test-database.js';
import { ProcessImport } from '../../../../src/imports/csv-import/application/use-cases/process-import.js';
import { Import } from '../../../../src/imports/csv-import/domain/import.js';
import { CsvParseReader } from '../../../../src/imports/csv-import/infrastructure/csv-parse-reader.js';
import { TypeOrmImportRepository } from '../../../../src/imports/csv-import/infrastructure/typeorm-import-repository.js';
import { FsFileStorage } from '../../../../src/platform/infrastructure/storage/fs-file-storage.js';
import { TypeOrmProjectAccess } from '../../../../src/project-management/tasks/infrastructure/typeorm-project-access.js';
import { TypeOrmTaskRepository } from '../../../../src/project-management/tasks/infrastructure/typeorm-task-repository.js';

function sampleCsv(rows: number, invalidEvery: number): string {
  const lines = ['title,description,priority'];
  for (let row = 1; row <= rows; row += 1) {
    lines.push(row % invalidEvery === 0 ? `,no title,HIGH` : `Task ${row},"row ${row}",LOW`);
  }
  return lines.join('\n');
}

describe('ProcessImport (AC10)', () => {
  let db: TestDatabase;
  let storage: FsFileStorage;
  const owner = randomUUID();
  const project = randomUUID();

  const sql = <T = unknown>(text: string, params: unknown[] = []) =>
    db.dataSource.query<T[]>(text, params);

  const processImport = () =>
    new ProcessImport({
      unitOfWork: db.unitOfWork,
      imports: new TypeOrmImportRepository(db.unitOfWork),
      tasks: new TypeOrmTaskRepository(db.unitOfWork),
      access: new TypeOrmProjectAccess(db.unitOfWork),
      storage,
      csv: new CsvParseReader(),
      clock: { now: () => new Date() },
    });

  async function requestImport(csv: string, totalRows: number): Promise<string> {
    const storageKey = await storage.put(Buffer.from(csv));
    const requested = Import.request({
      id: randomUUID(),
      projectId: project,
      requesterId: owner,
      fileName: 'tasks.csv',
      storageKey,
      totalRows,
      now: new Date(),
    });
    await db.unitOfWork.run(() => new TypeOrmImportRepository(db.unitOfWork).add(requested));
    return requested.id;
  }

  const importRow = async (id: string) =>
    (
      await sql<{ status: string; succeeded: number; failed: number }>(
        `SELECT status, succeeded, failed FROM imports WHERE id = $1`,
        [id],
      )
    )[0];

  const count = async (text: string, id: string) => (await sql<{ n: number }>(text, [id]))[0]!.n;

  beforeAll(async () => {
    db = await openTestDatabase();
    await db.truncateAll();
    storage = new FsFileStorage(await mkdtemp(join(tmpdir(), 'imports-')));
    await sql(
      `INSERT INTO users (id, email, display_name, password_hash, version) VALUES ($1, 'owner-import@example.com', 'Owner', 'h', 1)`,
      [owner],
    );
    await sql(`INSERT INTO projects (id, name, version) VALUES ($1, 'P', 1)`, [project]);
    await sql(
      `INSERT INTO project_members (project_id, user_id, role, joined_at) VALUES ($1, $2, 'OWNER', now())`,
      [project, owner],
    );
  });

  afterAll(() => db.close());

  it(
    '10 000 rows with 100 invalid → 9 900 tasks, 100 report rows, exact counters; a re-run changes nothing',
    { timeout: 180_000 },
    async () => {
      const id = await requestImport(sampleCsv(10_000, 100), 10_000);

      await processImport().execute(id);
      await processImport().execute(id);

      expect(await importRow(id)).toEqual({
        status: 'COMPLETED_WITH_ERRORS',
        succeeded: 9_900,
        failed: 100,
      });
      expect(await count(`SELECT count(*)::int AS n FROM tasks WHERE import_id = $1`, id)).toBe(
        9_900,
      );
      const report = await sql<{ row_number: number; error: string }>(
        `SELECT row_number, error FROM import_rows WHERE import_id = $1 AND outcome = 'FAILED' ORDER BY row_number`,
        [id],
      );
      expect(report.map((row) => row.row_number)).toEqual(
        Array.from({ length: 100 }, (_, index) => (index + 1) * 100),
      );
      expect(report[0]?.error).toMatch(/title/);
    },
  );
});
