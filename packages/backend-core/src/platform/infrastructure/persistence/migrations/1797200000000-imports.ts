import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Imports1797200000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE imports (
        id uuid PRIMARY KEY,
        project_id uuid NOT NULL REFERENCES projects (id) ON DELETE RESTRICT,
        requester_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
        status text NOT NULL
          CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'COMPLETED_WITH_ERRORS', 'FAILED')),
        file_name text NOT NULL,
        storage_key text NOT NULL UNIQUE,
        total_rows int NOT NULL CHECK (total_rows BETWEEN 1 AND 10000),
        succeeded int NOT NULL DEFAULT 0 CHECK (succeeded >= 0),
        failed int NOT NULL DEFAULT 0 CHECK (failed >= 0),
        next_row_number int NOT NULL DEFAULT 1,
        failure_reason text CHECK ((status = 'FAILED') = (failure_reason IS NOT NULL)),
        started_at timestamptz,
        finished_at timestamptz,
        version int NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CHECK (succeeded + failed <= total_rows)
      )
    `);
    await queryRunner.query(`
      CREATE TABLE import_rows (
        import_id uuid NOT NULL REFERENCES imports (id) ON DELETE RESTRICT,
        row_number int NOT NULL CHECK (row_number >= 1),
        outcome text NOT NULL CHECK (outcome IN ('SUCCEEDED', 'FAILED')),
        task_id uuid REFERENCES tasks (id) ON DELETE RESTRICT DEFERRABLE INITIALLY DEFERRED,
        error text,
        created_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (import_id, row_number),
        CHECK ((outcome = 'SUCCEEDED') = (task_id IS NOT NULL)),
        CHECK ((outcome = 'FAILED') = (error IS NOT NULL))
      )
    `);
    await queryRunner.query(
      `ALTER TABLE tasks ADD CONSTRAINT tasks_import_id_fkey FOREIGN KEY (import_id) REFERENCES imports (id)`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE tasks DROP CONSTRAINT tasks_import_id_fkey`);
    await queryRunner.query(`DROP TABLE import_rows`);
    await queryRunner.query(`DROP TABLE imports`);
  }
}
