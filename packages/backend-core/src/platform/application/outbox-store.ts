export type OutboxMessage = { id: string; type: string; payload: Record<string, unknown> };

export interface OutboxStore {
  lockPending(limit: number): Promise<OutboxMessage[]>;
  markPublished(id: string): Promise<void>;
  markUnroutable(id: string): Promise<void>;
  markProcessed(id: string): Promise<void>;
}

export const OUTBOX_STORE = Symbol('OUTBOX_STORE');
