import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Attachments1797100000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE attachments (
        id uuid PRIMARY KEY,
        project_id uuid NOT NULL,
        task_id uuid NOT NULL,
        uploader_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
        file_name text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 255),
        content_type text NOT NULL CHECK (content_type IN ('application/pdf', 'image/png', 'image/jpeg')),
        size_bytes int NOT NULL CHECK (size_bytes BETWEEN 1 AND 10485760),
        storage_key text NOT NULL UNIQUE,
        version int NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        FOREIGN KEY (project_id, task_id) REFERENCES tasks (project_id, id) ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX attachments_by_task ON attachments (project_id, task_id, created_at DESC, id DESC)`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE attachments`);
  }
}
