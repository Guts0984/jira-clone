import { writeFileSync } from 'node:fs';
import type { OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';

export const HEARTBEAT_FILE = '/tmp/worker-heartbeat';
export const HEARTBEAT_INTERVAL_MS = 10_000;

export class Heartbeat implements OnApplicationBootstrap, OnApplicationShutdown {
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly filePath: string,
    private readonly intervalMs: number,
  ) {}

  onApplicationBootstrap(): void {
    this.beat();
    this.timer = setInterval(() => this.beat(), this.intervalMs);
  }

  onApplicationShutdown(): void {
    clearInterval(this.timer);
  }

  private beat(): void {
    writeFileSync(this.filePath, new Date().toISOString());
  }
}
