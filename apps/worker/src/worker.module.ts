import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module.js';
import { HEARTBEAT_FILE, HEARTBEAT_INTERVAL_MS, Heartbeat } from './health/heartbeat.js';
import { LoggingModule } from './logging/logging.module.js';
import { OutboxModule } from './outbox/outbox.module.js';
import { PersistenceModule } from './persistence/persistence.module.js';
import { RedisModule } from './redis/redis.module.js';

/**
 * Shutdown order (Nest runs every `beforeApplicationShutdown` hook, then every `onApplicationShutdown` hook):
 * 1. before: stop taking work — outbox relay (finishes its batch, closes queues); BullMQ workers (W3+).
 * 2. on:     close connections — heartbeat, database pool, Redis.
 */
@Module({
  imports: [ConfigModule, LoggingModule, PersistenceModule, RedisModule, OutboxModule],
  providers: [
    { provide: Heartbeat, useFactory: () => new Heartbeat(HEARTBEAT_FILE, HEARTBEAT_INTERVAL_MS) },
  ],
})
export class WorkerModule {}
