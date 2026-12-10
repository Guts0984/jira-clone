import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Identity1796923125728 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE users (
        id uuid PRIMARY KEY,
        email text NOT NULL CONSTRAINT users_email_key UNIQUE,
        display_name text NOT NULL,
        password_hash text NOT NULL,
        version int NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`
      CREATE TABLE login_throttle (
        email text PRIMARY KEY,
        failed_count int NOT NULL DEFAULT 0 CHECK (failed_count >= 0),
        locked_until timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`
      CREATE TABLE refresh_sessions (
        id uuid PRIMARY KEY,
        user_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
        refresh_hash text NOT NULL CONSTRAINT refresh_sessions_refresh_hash_key UNIQUE,
        expires_at timestamptz NOT NULL,
        ended_at timestamptz,
        end_reason text CHECK (end_reason IN ('LOGGED_OUT', 'ROTATED', 'REUSE_DETECTED')),
        replaced_by_id uuid REFERENCES refresh_sessions (id) ON DELETE SET NULL,
        version int NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX refresh_sessions_active_by_user ON refresh_sessions (user_id) WHERE ended_at IS NULL`,
    );
    await queryRunner.query(`
      ALTER TABLE activity_logs ADD CONSTRAINT activity_logs_actor_id_fkey
        FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE activity_logs DROP CONSTRAINT activity_logs_actor_id_fkey`,
    );
    await queryRunner.query(`DROP TABLE refresh_sessions`);
    await queryRunner.query(`DROP TABLE login_throttle`);
    await queryRunner.query(`DROP TABLE users`);
  }
}
