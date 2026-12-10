# BullMQ — distilled notes (paraphrased; re-read the sources)

Sources (read 2026-12-09):
- https://docs.bullmq.io/guide/retrying-failing-jobs
- https://docs.bullmq.io/patterns/idempotent-jobs
- https://docs.bullmq.io/guide/workers/graceful-shutdown
- https://docs.bullmq.io/guide/workers/stalled-jobs
- https://docs.bullmq.io/guide/going-to-production
- Also read: https://docs.bullmq.io/guide/jobs/job-ids , https://docs.bullmq.io/guide/jobs/deduplication ,
  https://docs.bullmq.io/patterns/stop-retrying-jobs (UnrecoverableError — confirm name in installed version)

## Retries
- Retries only happen if `attempts > 1` (per job or `defaultJobOptions`).
- Backoff: `fixed` (constant delay, optional jitter), `exponential` (delay doubles per attempt), or custom strategy.
  No backoff = immediate retry.
- A job fails when the processor throws (throw real `Error` objects) or when it stalls more than the allowed count.
  Retried jobs go back to waiting.

## Idempotency
- A job must leave the same final state whether it succeeds first time or after a failed attempt → design for re-runs.
- Keep jobs small and atomic; split complex work.
- Our design: durable idempotency in PostgreSQL — `unique(import_id, row_number)`; each batch is one DB transaction
  that inserts import_rows + tasks with `ON CONFLICT DO NOTHING` and updates counters only for rows actually inserted.
  Re-running a batch is a no-op. Job id = importId so the outbox relay can't enqueue duplicates (check Job Ids docs).

## Stalled jobs & crashes
- A worker holds a lock and must keep renewing it; CPU-heavy synchronous work blocks the event loop → lock not renewed →
  job considered stalled → moved back to waiting; after the max stall count → failed.
- After an ungraceful crash, other/new workers pick stalled jobs up.
- → Parse CSV with a streaming parser and `await` per batch so the loop yields.

## Graceful shutdown
- `worker.close()` waits for active jobs (no built-in timeout in the TS SDK). Wire SIGINT/SIGTERM → `await worker.close()`
  → close DB/Redis → exit. Set compose `stop_grace_period` accordingly. Jobs exceeding the grace period may stall.

## Production settings
- Redis persistence: AOF, `appendfsync everysec`.
- `maxmemory-policy noeviction` (eviction breaks queues).
- Worker connection: `maxRetriesPerRequest: null`. Queue (producer) connection: `enableOfflineQueue: false` to fail fast.
- ioredis reconnects forever with backoff by default — test Redis down at start, mid-run, and shutdown during active jobs.
- Log `uncaughtException` / `unhandledRejection`.
- Auto-remove completed/failed jobs with caps (keep more failed).
