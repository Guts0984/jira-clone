import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Tasks1797000000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE tasks (
        id uuid PRIMARY KEY,
        project_id uuid NOT NULL REFERENCES projects (id) ON DELETE RESTRICT,
        title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 150 AND title = btrim(title)),
        description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 5000),
        status text NOT NULL DEFAULT 'TODO' CHECK (status IN ('TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE')),
        priority text NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
        assignee_id uuid REFERENCES users (id) ON DELETE RESTRICT,
        due_date date,
        import_id uuid,
        version int NOT NULL,
        deleted_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (project_id, id)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX tasks_newest ON tasks (project_id, created_at DESC, id DESC) WHERE deleted_at IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX tasks_by_status ON tasks (project_id, status, created_at DESC, id DESC) WHERE deleted_at IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX tasks_by_assignee ON tasks (project_id, assignee_id)
       WHERE deleted_at IS NULL AND assignee_id IS NOT NULL`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE tasks`);
  }
}
