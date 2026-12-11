# Part W — Worker (outbox relay, policies, import process manager)

Skill: `backend-hexagonal-ddd` (+ `infra-docker-nginx` for Redis/compose). The worker is a separate process
(`apps/worker`) that reuses domain/application code from `packages/backend-core`; queue consumers are **inbound adapters**
that call application use cases. Book: ch. 9 (outbox, saga, process manager), ch. 15 ("assume the worst": duplicates,
crashes, out-of-order delivery). W1–W3 run in the Tasks slice (needed for decision #8); W4–W6 in the Import slice.

---

### W1 — Worker bootstrap & lifecycle `[x]`
**Depends on:** B8
**Read first:** NestJS standalone applications; BullMQ going-to-production, graceful shutdown, stalled jobs.
**Scope:**
- [ ] Nest application context (no HTTP server) with config/env validation, JSON logger with `jobId`/`eventId`/`importId`
  context, TypeORM + UoW shared with backend-core.
- [ ] Redis connection: worker `maxRetriesPerRequest: null`; producer side `enableOfflineQueue: false`; startup check warns
  if `maxmemory-policy` ≠ `noeviction`.
- [ ] SIGTERM/SIGINT → stop relay loop → `await worker.close()` → close DB/Redis → exit 0; `uncaughtException` /
  `unhandledRejection` logged; compose `stop_grace_period` set.
- [ ] Health: lightweight probe used by the compose healthcheck.
- [ ] Testcontainers Redis helper for integration tests (moved here from B2).
**Done when:** `docker compose stop worker` exits cleanly (exit code 0, logs show the close sequence).
**Review focus:** shutdown order.

### W2 — Outbox relay (generic) `[x]`
**Depends on:** W1
**Read first:** book ch. 9 "Outbox" (polling publisher, at-least-once); PostgreSQL `FOR UPDATE SKIP LOCKED`;
BullMQ Job Ids / Deduplication; retrying failing jobs.
**Scope:**
- [ ] Poll loop: in a transaction select unpublished `outbox_messages` `FOR UPDATE SKIP LOCKED LIMIT n`, route by type to a
  BullMQ queue (`project-events` for `MemberRemoved`, `imports` for `ImportRequested`), `jobId = outbox message id`
  (dedup), mark published; on Redis error leave unpublished and back off. Safe with several worker replicas.
- [ ] Delivery is **at least once**; consumers must be idempotent. Exactly-once is not promised — say so in ADR 0005.
- [ ] Integration tests (Testcontainers Postgres + Redis): Redis down → rows stay pending → Redis up → job enqueued once.
**Done when:** AC11 (enqueue-failure part) green.
**Review focus:** what happens if the process dies between `add` and "mark published".

### W3 — Policy: unassign tasks of a removed member `[ ]`
**Depends on:** W2, B8
**Read first:** book ch. 9 (saga: event → command, eventual consistency), ch. 12 (policies).
**Scope:**
- [ ] Consumer for `MemberRemoved` → `UnassignTasksOfRemovedMember` use case: query task ids assigned to the user in that
  project; for **each task, its own transaction**: load → `task.unassign(reason: member removed)` → save with version
  (on version conflict: reload and retry a few times) → `TaskUnassigned` lands in the activity log.
- [ ] Idempotent: already-unassigned tasks are skipped; re-delivery changes nothing. If the user was re-added before the
  policy ran, skip (check current membership first) — note this rule in the UL scenarios.
- [ ] Tests: remove member with 3 assigned tasks → eventually all unassigned + 3 activity rows; duplicate delivery → no
  extra rows; concurrent task edit → retried, no lost update.
- [ ] UI note for F7: after removal, show "tasks will be unassigned shortly".
**Done when:** tests green; decision #8 demonstrated end to end.
**Review focus:** why this is eventually consistent and why that is acceptable.

### W4 — CSV import process manager `[ ]`
**Depends on:** W2, B14
**Read first:** book ch. 9 (process manager), ch. 5 (idempotency); csv-parse streaming docs; BullMQ idempotent jobs,
retrying (UnrecoverableError / stop-retrying page).
**Scope:**
- [ ] Consumer (inbound adapter) for `ImportRequested` → `ProcessImportUseCase`, which drives the `Import` aggregate.
- [ ] PENDING→PROCESSING; stream-parse the stored file (UTF-8, strip BOM, exact header check — wrong header → FAILED,
  non-retryable), ≤ 10 000 rows (beyond → FAILED with reason — confirm in review note).
- [ ] Resume from the `Import` cursor; batches of ~500 rows; **each batch one transaction** (decision #19 — documented
  exception: only new tasks): re-check requester role + project not archived (P7) → validate each row with the **same
  VOs** as the API (`Title`, `Description`, `Priority`) → insert `import_rows` `ON CONFLICT (import_id,row_number) DO NOTHING
  RETURNING` → `Task.create` (TODO) only for newly inserted ok rows (task carries `import_row_id`, unique) →
  `import.recordBatch(succeeded, failed, cursor)` with version → events → activity.
- [ ] Final `ImportCompleted` (COMPLETED or COMPLETED_WITH_ERRORS); transient errors (DB/Redis connection) → throw for
  BullMQ retry with backoff; permanent → `ImportFailed`.
- [ ] Sample CSV generator script (`pnpm gen:csv --rows 10000 --invalid 100`).
- [ ] Integration test AC10: 10 000 rows with 100 invalid → 9 900 tasks, 100 errors, counters exact.
**Done when:** AC10 green.
**Review focus:** why re-running a batch can't duplicate tasks or counters; why the import is a process manager, not a saga.

### W5 — Crash/retry proof `[ ]`
**Depends on:** W4
**Scope:**
- [ ] Integration test: kill/close the worker mid-import (after k batches), start a new worker, import completes; no
  duplicate tasks (`count(*)` = expected), counters exact (AC11).
- [ ] Integration test: forced transient error in batch k → retry → same result.
- [ ] Test: requester demoted / project archived mid-import → FAILED with reason, already imported tasks kept (P7).
- [ ] Script for runbook lab 6 (`docker compose kill worker` during a 10k import, restart, SQL checks).
**Done when:** AC11 green; lab script works locally.

### W6 — Maintenance jobs: orphan files & import files `[ ]`
**Depends on:** W4, B12
**Scope:**
- [ ] Repeatable BullMQ job (job scheduler API of the installed BullMQ version): list storage keys older than a grace
  period with no DB row → delete; log counts. Delete import source files after terminal status + retention.
- [ ] Test with a planted orphan file.
**Done when:** test green; documented in ADR 0005 and the runbook.
