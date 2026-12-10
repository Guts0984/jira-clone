# TypeORM + PostgreSQL — distilled notes (paraphrased; re-read the sources)

Sources (read 2026-12-09):
- https://typeorm.io/docs/transactions
- https://typeorm.io/docs/migrations/why (+ sibling pages: setup, generating, executing, reverting)
- https://www.postgresql.org/docs/current/transaction-iso.html
- Also: https://www.postgresql.org/docs/current/using-explain.html , /sql-select.html#SQL-FOR-UPDATE-SHARE ,
  /ddl-constraints.html , /indexes-partial.html , /app-pgdump.html , /app-pgrestore.html

## Transactions in TypeORM
- `dataSource.transaction(cb)` gives a transactional EntityManager; **everything** in the transaction must go through
  that manager — never the global one.
- Isolation level can be passed as the first argument (or as a DataSource default); unsupported levels throw.
- Manual mode: `createQueryRunner()` → `connect()` → `startTransaction()` → commit/rollback → `release()` in `finally`;
  a transaction lives on one query runner.
- Our design: UnitOfWork adapter wraps `dataSource.transaction`, puts the manager into AsyncLocalStorage; repositories
  read it. Integration test: throw after the first write → nothing persisted (AC05 pattern).

## Migrations
- `synchronize` is unsafe once a database holds data; schema changes go through migration files (SQL that moves the
  schema forward, with `down` to revert).
- Our design: TypeORM CLI data source file in `apps/api` (or backend-core); `migrate` compose service runs
  `migration:run` once and exits; app replicas never run migrations. Every migration has a working `down`; CI runs
  up → down → up on a fresh DB.

## Isolation & optimistic locking (PostgreSQL)
- READ COMMITTED: a second concurrent `UPDATE` waits for the first; after commit it **re-evaluates the WHERE** on the
  new row version. So `UPDATE … WHERE id=$1 AND version=$n` from a stale writer matches 0 rows → conflict.
  A single conditional UPDATE is therefore safe; a separate read followed by a write is not.
- REPEATABLE READ / SERIALIZABLE: conflicting updates fail with SQLSTATE `40001` and the whole transaction must be retried.
- Our choice: READ COMMITTED + version in the UPDATE's WHERE (+ `affected === 0` → 404/409). Explain in ADR.
- Membership race: read membership with `SELECT … FOR SHARE` inside the transaction; a concurrent `DELETE` of that
  membership must wait for our commit (or we see it gone).

## Schema conventions for this project
- UUID PKs (`gen_random_uuid()` or app-generated v7), `timestamptz`, FKs everywhere, explicit `ON DELETE` choice per FK.
- `unique(project_id, user_id)` on project_members; partial unique index "one OWNER per project".
- `unique(import_id, row_number)` on import_rows.
- `version int not null default 1` on tasks; soft delete via `deleted_at`; list indexes filter `WHERE deleted_at IS NULL`.
- Stable ordering: every ORDER BY ends with `id`.
- Show `EXPLAIN (ANALYZE, BUFFERS)` before/after index on 10k+ tasks; explain N+1 (assignee names → join or batch).
