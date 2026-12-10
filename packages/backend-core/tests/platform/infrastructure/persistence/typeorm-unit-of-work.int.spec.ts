import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { openTestDatabase, type TestDatabase } from '../../../../src/test-setup/test-database.js';

describe('TypeOrmUnitOfWork', () => {
  let db: TestDatabase;

  const countNotes = async (): Promise<number> => {
    const [row] = await db.dataSource.query<{ count: number }[]>(
      `SELECT count(*)::int AS count FROM uow_notes`,
    );
    return row?.count ?? -1;
  };

  beforeAll(async () => {
    db = await openTestDatabase();
    await db.dataSource.query(`CREATE TABLE IF NOT EXISTS uow_notes (text text NOT NULL)`);
  });

  beforeEach(async () => {
    await db.truncateAll();
  });

  afterAll(async () => {
    await db.close();
  });

  it('rolls back both inserts when the work throws', async () => {
    const failing = db.unitOfWork.run(async () => {
      await db.unitOfWork.manager().query(`INSERT INTO uow_notes VALUES ('first')`);
      await db.unitOfWork.manager().query(`INSERT INTO uow_notes VALUES ('second')`);
      throw new Error('use case failed');
    });

    await expect(failing).rejects.toThrow('use case failed');
    expect(await countNotes()).toBe(0);
  });

  it('reuses the open transaction for a nested run', async () => {
    const failing = db.unitOfWork.run(async () => {
      const outer = db.unitOfWork.manager();
      await outer.query(`INSERT INTO uow_notes VALUES ('outer')`);

      await db.unitOfWork.run(async () => {
        expect(db.unitOfWork.manager()).toBe(outer);
        await db.unitOfWork.manager().query(`INSERT INTO uow_notes VALUES ('inner')`);
      });

      throw new Error('outer failed after the nested run');
    });

    await expect(failing).rejects.toThrow('outer failed');
    expect(await countNotes()).toBe(0);
  });
});
