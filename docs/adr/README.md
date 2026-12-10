# Architecture decision records

Format (assignment §12): context · options · decision · consequences. Short decisions live in `docs/decisions.md`;
an ADR explains the bigger ones and cites the book (Khononov, *Learning DDD*).

| ADR | Decision |
|---|---|
| [0001](0001-modular-monolith.md) | Modular monolith; contexts as modules; repo layout |
| [0002](0002-aggregate-boundaries.md) | Aggregate boundaries; one aggregate per transaction + 3 exceptions |
| [0003](0003-transactions.md) | Unit of work, READ COMMITTED + version check, membership read lock, events in the same transaction |
| [0004](0004-fsd-ssr-cache.md) | FSD with `_app`/`_pages`, per-request QueryClient, state in URL/Query, no Zustand |
| [0005](0005-storage-and-queue-reliability.md) | Storage port + compensation + orphan cleanup; outbox; AOF + re-send of lost jobs |
| [0006](0006-auth-model.md) | Cookies, rotation, CSRF, Argon2id, two-layer throttling |
| [0007](0007-contracts-from-openapi.md) | Frontend types generated from OpenAPI |
| [0008](0008-business-logic-pattern-per-module.md) | Domain model everywhere; where the book would be simpler |
| [0009](0009-domain-events-activity-log.md) | Domain events → activity log; event sourcing rejected |
| [0010](0010-eventual-consistency-policies.md) | Member removal and import as policies / process manager |

## Every "choose and document" item in the assignment

| Assignment asks (§) | Answered in |
|---|---|
| Repo layout; alternatives in an ADR (§3) | ADR 0001 |
| Explain the auth model (§4) | ADR 0006 |
| Removing a member: unassign or reject (§4) | ADR 0010, #8 |
| Compensation for file/DB failures; orphan cleanup (§4) | ADR 0005, #31 |
| PostgreSQL + Redis not atomic: recovery (§4) | ADR 0005, #10, #66 |
| Rights revoked / project archived before the import runs (§4) | ADR 0010, #34 |
| Ubiquitous language, contexts, context map; is Activity its own capability (§5.1) | `ubiquitous-language.md`, `architecture.md` §2–3, ADR 0001 |
| Transaction-scoped repositories; race with revoked membership (§5.3) | ADR 0003 |
| Entity cross-imports only with a reason; Zustand only with a reason (§2, §6) | ADR 0004 |
| Cascade / restrict / soft delete; indexes; owner not duplicated (§7) | `erd.md` §4–6, #49 |
| Isolation levels, optimistic locking, rollback, pooling (§7) | ADR 0003 |
| 403 / 404 policy (§8) | #9, #61, `api.md` §2 |
| Redis persistence: AOF or a justified alternative (§9) | ADR 0005, #66 |
| Required ADRs: monolith, aggregates, transactions, FSD/SSR/cache, storage/queue (§12) | 0001–0005 |
| Not design decisions, shown later: EXPLAIN ANALYZE + N+1 (§7), Docker labs (§9) | B10, Q3 runbook |
