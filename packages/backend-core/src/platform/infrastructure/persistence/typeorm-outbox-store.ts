import type { OutboxMessage, OutboxStore } from '../../application/outbox-store.js';
import type { TypeOrmUnitOfWork } from './typeorm-unit-of-work.js';

const RESEND_AFTER = '5 minutes';

export class TypeOrmOutboxStore implements OutboxStore {
  constructor(private readonly unitOfWork: TypeOrmUnitOfWork) {}

  lockPending(limit: number): Promise<OutboxMessage[]> {
    return this.unitOfWork.manager().query<OutboxMessage[]>(
      `SELECT id, type, payload FROM outbox_messages
       WHERE processed_at IS NULL
         AND (published_at IS NULL OR published_at < now() - interval '${RESEND_AFTER}')
       ORDER BY occurred_at, id
       LIMIT $1
       FOR UPDATE SKIP LOCKED`,
      [limit],
    );
  }

  async markPublished(id: string): Promise<void> {
    await this.unitOfWork
      .manager()
      .query(
        `UPDATE outbox_messages SET published_at = now(), attempts = attempts + 1 WHERE id = $1`,
        [id],
      );
  }

  async markUnroutable(id: string): Promise<void> {
    await this.unitOfWork.manager().query(
      `UPDATE outbox_messages SET published_at = now(), processed_at = now(), last_error = 'no consumer'
         WHERE id = $1`,
      [id],
    );
  }

  async markProcessed(id: string): Promise<void> {
    await this.unitOfWork
      .manager()
      .query(`UPDATE outbox_messages SET processed_at = now() WHERE id = $1`, [id]);
  }
}
