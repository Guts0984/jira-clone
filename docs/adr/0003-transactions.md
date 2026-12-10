# ADR 0003 — Transaction strategy

**Status:** accepted · 2026-12-10 · decisions #17, #35, #67

## Context
The assignment's defence scenario (§5.3): change a task's status and write the audit entry atomically, no
check-then-update, no race with a membership being revoked; explain isolation levels, optimistic locking, rollback and
connection pooling. Book: the application layer is a transaction script around one aggregate (ch. 5–6).

## Options
- **Isolation:** READ COMMITTED (PostgreSQL default) vs REPEATABLE READ / SERIALIZABLE (fail with 40001 → whole
  transaction must be retried).
- **Lost updates:** pessimistic `SELECT … FOR UPDATE` before editing vs optimistic version check in the `UPDATE`.
- **Passing the transaction:** pass an `EntityManager` through every call vs a unit of work that stores it in
  AsyncLocalStorage.

## Decision
- **Unit of work:** `UnitOfWork.run(fn)` opens `dataSource.transaction()` and puts its `EntityManager` in
  AsyncLocalStorage; every repository uses that manager, so everything inside `run` commits or rolls back together.
- **READ COMMITTED + version in the UPDATE:** `UPDATE … SET …, version = version + 1 WHERE id = $1 AND version = $2`.
  Under READ COMMITTED a second writer waits, then PostgreSQL re-checks the `WHERE` on the new row → 0 rows → 409
  `VERSION_CONFLICT` (AC04). No retry loops needed.
- **Membership race (#35):** the use case reads the actor's membership `SELECT … FOR SHARE` first. A concurrent
  "remove member" waits for our commit, or we see the membership gone → 404. Assigning also reads the **assignee's**
  membership `FOR SHARE`.
- **Events in the same transaction (#17):** saving an aggregate writes its recorded events to `activity_logs` (and
  public ones to `outbox_messages`). If that insert fails, the status change rolls back (AC05).
- **Login (#67):** one transaction for "create Session + reset attempts" (ADR 0002 exception).
- **Pooling:** one pg pool per process, size from env; the pool size × replicas must stay below PostgreSQL's
  `max_connections` (checked in Q3 labs).

## Consequences
- + One rule for every write: open UoW → check access → load → command → save with version.
- + No deadlock-prone pessimistic locks on tasks.
- − Clients must send `version` and handle 409 (frontend shows "changed by someone else", reloads).
- − Everything inside `run` must use the ALS manager. A repository that grabs the global one escapes the transaction →
  integration test: throw after the first write, nothing is saved.
