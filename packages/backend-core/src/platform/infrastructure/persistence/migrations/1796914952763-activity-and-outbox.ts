import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ActivityAndOutbox1796914952763 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE activity_logs (
        id uuid PRIMARY KEY,
        project_id uuid NOT NULL,
        actor_id uuid,
        action text NOT NULL,
        entity_type text NOT NULL,
        entity_id uuid NOT NULL,
        occurred_at timestamptz NOT NULL,
        metadata jsonb NOT NULL DEFAULT '{}'
      )
    `);
    await queryRunner.query(
      `CREATE INDEX activity_logs_project_feed ON activity_logs (project_id, occurred_at DESC, id DESC)`,
    );
    await queryRunner.query(`
      CREATE FUNCTION activity_logs_reject_change() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        RAISE EXCEPTION 'activity_logs is append-only: % is not allowed', TG_OP
          USING ERRCODE = 'restrict_violation';
      END;
      $$
    `);
    await queryRunner.query(`
      CREATE TRIGGER activity_logs_append_only
        BEFORE UPDATE OR DELETE ON activity_logs
        FOR EACH ROW EXECUTE FUNCTION activity_logs_reject_change()
    `);

    await queryRunner.query(`
      CREATE TABLE outbox_messages (
        id uuid PRIMARY KEY,
        type text NOT NULL,
        payload jsonb NOT NULL,
        occurred_at timestamptz NOT NULL,
        published_at timestamptz,
        processed_at timestamptz,
        attempts int NOT NULL DEFAULT 0,
        last_error text
      )
    `);
    await queryRunner.query(
      `CREATE INDEX outbox_messages_unpublished ON outbox_messages (occurred_at, id) WHERE published_at IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX outbox_messages_unprocessed ON outbox_messages (published_at) WHERE processed_at IS NULL AND published_at IS NOT NULL`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE outbox_messages`);
    await queryRunner.query(`DROP TABLE activity_logs`);
    await queryRunner.query(`DROP FUNCTION activity_logs_reject_change()`);
  }
}
