# ADR 0005 — File storage and queue reliability

**Status:** accepted · 2026-12-10 · decisions #10, #31, #50, #66, #68

## Context
Files are written to a volume and their details to PostgreSQL: two systems, no shared transaction. Import jobs go
through Redis/BullMQ, and PostgreSQL + Redis can't commit together either. The assignment wants compensation and orphan
cleanup described (§4), recovery for "import saved but never enqueued", Redis persistence (AOF or a justified
alternative, §9), retries, idempotency and **no exactly-once promise**. Book: outbox; at-least-once → consumers
deduplicate (ch. 9, 15).

## Options
- **Files:** database first then file (a crash leaves a row without bytes) vs file first then database (a crash leaves an
  orphan file).
- **Enqueue:** API writes to Redis after commit (lost if the API dies in between) vs periodic reconciliation of stuck
  imports vs **transactional outbox**.
- **Lost jobs inside Redis:** AOF only vs per-flow sweeps vs re-send from the outbox until the job is finished.

## Decision
- **Storage port** (`FileStorage`) with a filesystem adapter on the `uploads_data` volume; random storage keys; the
  user's file name is only displayed (#58). Never served as static files.
- **File first, then database; compensate (#31):** if saving the details fails, delete the file. A crash between the
  two steps leaves an orphan → files older than a day that no row references are deleted by a manual cleanup procedure (the scheduled job W6 was cut, #96).
  Deleting an attachment: row first, then file; a failed file delete leaves an orphan for the same procedure.
  **Manual orphan cleanup:** list `storage_key` from `attachments` (and stored import files once B14 exists), list files
  in `/app/uploads` older than 24 h (`find /app/uploads -type f -mmin +1440`), delete the files not in the list. The age
  limit skips uploads that are written but not committed yet.
- **Transactional outbox (#10):** the change and an `outbox_messages` row commit together. The **worker** relays them
  (`FOR UPDATE SKIP LOCKED`), so the API never talks to Redis (#68) and keeps working when Redis is down.
- **Lost jobs (#66):** Redis AOF, fsync every second. The consumer sets `processed_at` when the job's work is done; the
  relay re-sends rows handed over but not processed after a few minutes. Job id = outbox id.
- **At least once, never exactly once:** the relay (`apps/worker/src/outbox/outbox-relay.ts`) may hand a row to Redis
  twice — e.g. it dies after `queue.add` but before marking the row published. `jobId = outbox id` drops the copy while the
  job still exists in Redis; after that, consumers must be idempotent. Exactly-once delivery is not promised.
- **Idempotent consumers:** unassign checks "still not a member and still assignee" (#21); import batches record each
  row once (`import_rows` PK) and resume from `next_row_number`. BullMQ retries with exponential backoff.

## Consequences
- + "Saved but never sent" and "sent but lost" both recover automatically (AC11).
- + Duplicates are harmless by design; we promise **at-least-once**, never exactly-once.
- − More moving parts: relay, re-send, orphan cleanup. Relay and re-send have integration tests (W2, W5); orphan cleanup is manual (#96).
- − A re-send may run a job twice. Correctness relies on the idempotency checks above.
