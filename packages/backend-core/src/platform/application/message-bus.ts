import type { OutboxMessage } from './outbox-store.js';

export interface MessageBus {
  isReady(): boolean;
  canRoute(type: string): boolean;
  publish(message: OutboxMessage): Promise<void>;
}

export const MESSAGE_BUS = Symbol('MESSAGE_BUS');
