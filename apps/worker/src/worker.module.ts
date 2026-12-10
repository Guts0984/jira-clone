import { Module } from '@nestjs/common';
import { HEARTBEAT_FILE, HEARTBEAT_INTERVAL_MS, Heartbeat } from './health/heartbeat.js';

@Module({
  providers: [
    { provide: Heartbeat, useFactory: () => new Heartbeat(HEARTBEAT_FILE, HEARTBEAT_INTERVAL_MS) },
  ],
})
export class WorkerModule {}
