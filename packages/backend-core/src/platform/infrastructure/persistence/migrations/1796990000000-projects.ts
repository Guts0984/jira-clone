import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Projects1796990000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE projects (
        id uuid PRIMARY KEY,
        name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
        description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 5000),
        archived_at timestamptz,
        version int NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`
      CREATE TABLE project_members (
        project_id uuid NOT NULL REFERENCES projects (id) ON DELETE RESTRICT,
        user_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
        role text NOT NULL CHECK (role IN ('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')),
        joined_at timestamptz NOT NULL,
        PRIMARY KEY (project_id, user_id)
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX project_members_one_owner ON project_members (project_id) WHERE role = 'OWNER'`,
    );
    await queryRunner.query(`CREATE INDEX project_members_by_user ON project_members (user_id)`);
    await queryRunner.query(`
      ALTER TABLE activity_logs ADD CONSTRAINT activity_logs_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE RESTRICT
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE activity_logs DROP CONSTRAINT activity_logs_project_id_fkey`,
    );
    await queryRunner.query(`DROP TABLE project_members`);
    await queryRunner.query(`DROP TABLE projects`);
  }
}
