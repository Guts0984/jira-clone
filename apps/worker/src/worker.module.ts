import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module.js';
import { ImportsModule } from './imports/imports.module.js';
import { HEARTBEAT_FILE, HEARTBEAT_INTERVAL_MS, Heartbeat } from './health/heartbeat.js';
import { LoggingModule } from './logging/logging.module.js';
import { OutboxModule } from './outbox/outbox.module.js';
import { ProjectManagementModule } from './project-management/project-management.module.js';
import { PersistenceModule } from './persistence/persistence.module.js';
import { RedisModule } from './redis/redis.module.js';

@Module({
  imports: [
    ConfigModule,
    LoggingModule,
    PersistenceModule,
    RedisModule,
    OutboxModule,
    ProjectManagementModule,
    ImportsModule,
  ],
  providers: [
    { provide: Heartbeat, useFactory: () => new Heartbeat(HEARTBEAT_FILE, HEARTBEAT_INTERVAL_MS) },
  ],
})
export class WorkerModule {}
