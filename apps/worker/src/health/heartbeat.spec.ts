import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Heartbeat } from './heartbeat.js';

describe('Heartbeat', () => {
  let dir: string;
  let file: string;

  beforeEach(() => {
    vi.useFakeTimers();
    dir = mkdtempSync(join(tmpdir(), 'heartbeat-'));
    file = join(dir, 'beat');
  });

  afterEach(() => {
    vi.useRealTimers();
    rmSync(dir, { recursive: true, force: true });
  });

  it('writes the file at start and again after each interval', () => {
    const heartbeat = new Heartbeat(file, 1000);

    heartbeat.onApplicationBootstrap();
    const first = readFileSync(file, 'utf8');
    vi.advanceTimersByTime(1000);

    expect(readFileSync(file, 'utf8')).not.toBe(first);
    heartbeat.onApplicationShutdown();
  });

  it('stops writing after shutdown', () => {
    const heartbeat = new Heartbeat(file, 1000);
    heartbeat.onApplicationBootstrap();
    heartbeat.onApplicationShutdown();
    const mtime = statSync(file).mtimeMs;

    vi.advanceTimersByTime(5000);

    expect(statSync(file).mtimeMs).toBe(mtime);
  });
});
