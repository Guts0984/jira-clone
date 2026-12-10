---
name: backend-hexagonal-ddd
description: Use for any code or design in apps/api, apps/worker or packages/backend-core — DDD per Khononov's "Learning Domain-Driven Design" (strategic + tactical) implemented with ports & adapters (= hexagonal = clean) in a NestJS modular monolith with TypeORM, PostgreSQL, Redis, BullMQ.
---

# Backend: DDD + ports & adapters in NestJS

**Primary reference: `references/learning-ddd-khononov.md`** (the book). Supporting notes: `ddd.md` (Fowler),
`hexagonal-clean.md` (Cockburn, Uncle Bob), `nestjs.md`, `typeorm-postgres.md`, `bullmq.md`, `security-owasp.md`.
Re-read the chapter named in the subpart's "Read first" (book PDF at `docs/books/learning-ddd.pdf` if the author put it there).

## 0. Strategic design comes first

1. **Ubiquitous language** (`docs/ubiquitous-language.md`): business terms only, one meaning per term, no synonyms,
   English nouns. Class, method, event, error and test names come from it. If code needs a word that isn't in the glossary,
   stop and add it (or ask) — don't invent a technical synonym.
2. **Subdomains** (discovered) — see the map in the book notes: core = task workflow, project membership & access;
   supporting = bulk import, comments, attachments, activity feed; generic = identity/auth, storage, rate limiting, queue.
3. **Bounded contexts** (designed; decision #18): **Identity**, **Project Management** (projects & members, tasks,
   comments, attachments, activity), **Imports**. One deployable, one team → module boundaries enforced by lint.
4. **Context map** (book ch. 4): Identity = upstream **open-host service** (published `UserDirectory` contract) →
   Project Management consumes it through an **anticorruption layer** adapter. Imports = downstream **conformist** to
   Project Management's task language, calling PM's application use case. Integration events between contexts use a small
   set of **public** events; internal domain events stay private.

## 1. One architecture, named correctly

Ports & adapters = hexagonal = clean = onion (book ch. 8: same pattern, different names). DDD is the methodology; its
domain model pattern **requires** ports & adapters because aggregates must not know about persistence.
The assignment requires this structure in every module (decision #16), so every module uses it — even supporting ones
the book would implement as transaction scripts (ADR 0008 lists them for the defense).

```
packages/backend-core/src/<context>/<module>/      # used by api and worker
  domain/{aggregates,entities,value-objects,events,errors,services}
  application/{use-cases,ports/in,ports/out,policies}
  infrastructure/   repositories (plain SQL + row mapping, #84), adapters
apps/api/src/<context>/<module>/presentation/http/{controllers,dto,mappers}
apps/api/src/<context>/<context>.module.ts          # composition root (api process)
apps/worker/src/<context>/consumers/                 # inbound queue adapters (policies, import process)
```
Only create folders that hold code. Contexts talk only through the other context's `application` public API
(`index.ts`) or published contracts — never repositories, ORM entities or domain internals.

## 2. Tactical rules (book ch. 5–6, 9)

1. **Domain = plain TypeScript.** No `@nestjs/*`, `typeorm`, `ioredis`, `bullmq`, `express`, no decorators.
2. **Value objects whenever you can**: IDs (`TaskId`, `ProjectId`, `UserId`), `Title`, `Description`, `Priority`,
   `TaskStatus`, `Role`, `Email`, `Version`. Immutable, validated in a static factory, `equals()` by value, and they hold the
   logic about their value (e.g. `TaskStatus.canTransitionTo(next)`).
3. **Aggregates** (consistency + transaction boundary; root is the only entry point; state changed only via commands;
   reference other aggregates by ID; as small as the invariants allow):
   - `Project` — **includes its members** (`Member` entities: userId + role). Invariants that need strong consistency:
     exactly one Owner; Owner can't be removed; Admin can't change the Owner or grant Owner/Admin; archived → no changes.
     Projects have few members, so loading them is cheap. (Proposal P1 in `docs/decisions.md`.)
   - `Task` — title, description, status + transition rules, priority, assignee (UserId), dueDate, version, deleted.
   - `Comment`, `Attachment` — small aggregates referencing taskId/projectId by ID.
   - `Import` (Imports context) — a **process manager** aggregate: status, counters, cursor, error report.
   - `User`, `Session` (Identity).
4. **One aggregate instance per transaction.** Documented exceptions only (ADR 0002):
   - an import batch creates up to ~500 **new** `Task` aggregates in one transaction (decision #19 — new aggregates have
     no concurrent writers; each task is still built through `Task.create`);
   - rows that are *records of* events (activity log, outbox) are written in the same transaction — they are not aggregates.
   Anything else touching two aggregates = domain event + outbox + policy (eventual consistency).
5. **Optimistic concurrency on every aggregate**: `version` column; save = single
   `UPDATE … SET …, version = version + 1 WHERE id = $1 AND version = $expected` ; 0 rows → reload → 404 or 409.
6. **Domain events**: aggregates record past-tense events in UL (`TaskCreated`, `TaskStatusChanged{from,to}`,
   `TaskAssigned`, `MemberAdded`, `MemberRoleChanged`, `MemberRemoved`, `ProjectArchived`, `CommentAdded`,
   `AttachmentUploaded`, `ImportRequested`, `ImportCompleted` …). The aggregate never publishes them itself.
7. **Activity log from events (decision #17)**: the persistence adapter, inside the same UoW transaction, appends every
   recorded event to `activity_logs` (actor, action = event name, entityId, projectId, timestamp, safe metadata) and the
   **public** ones to `outbox_messages`. Use cases cannot forget to log. Activity rows are immutable (no update/delete API;
   DB guard).
8. **Policies** (book ch. 12 purple stickies, ch. 9 sagas): "when `MemberRemoved` then `UnassignTasksOfMember`" runs in the
   worker from the outbox, one task per transaction, idempotent (skip if already unassigned). Removing a member is
   therefore **eventually consistent** for assignments (decision #8 revised); assigning a non-member is rejected
   immediately because `AssignTask` checks membership.
9. **Domain services**: stateless, read-only across aggregates — e.g. `AssigneeEligibility` (is user a member of
   project?), `ProjectPermissions` (role table as data → `can(role, action)`). Never write two aggregates.
10. **Application layer = transaction scripts around aggregates**: one class per use case, `execute(command)`: open UoW →
    authorize → load aggregate → call its command → save with expected version → UoW persists events → return a result DTO
    built from the strongly consistent model. No business rules here that belong in the aggregate.
11. **Query side**: list/search/report reads (task list, activity feed) go straight to tables via query ports returning
    read DTOs — no aggregate loading (book ch. 8: commands vs queries; not full CQRS).
12. **Ports** = TS interface + `Symbol` token in `application/ports/out`; adapters in `infrastructure`; bound in the module
    (`{ provide: TASK_REPOSITORY, useClass: TypeOrmTaskRepository }`); use cases registered with `useFactory` so
    `application/` has no NestJS imports. No ORM entity classes (#84): repositories write SQL and map rows to domain objects explicitly.
13. **Transactions**: `UnitOfWork.run()` → `dataSource.transaction()`, manager in AsyncLocalStorage, every repository uses
    it. READ COMMITTED + version check (ADR 0003).
14. **Authorization** inside the transaction: read the actor's membership with `SELECT … FOR SHARE` (a read lock, not a
    second aggregate write) so a concurrent removal waits. Outsider → 404, insufficient role → 403, archived → 409.
15. **Domain errors** with stable `code`s; one HTTP filter maps them. No HTTP in the domain.
16. **No `forwardRef`, no REQUEST scope** (ALS for request context).

## 3. Mandatory defense flow — ChangeTaskStatus

```
PATCH /api/v1/projects/:projectId/tasks/:taskId/status { status, version }
 → ValidationPipe (enum status, int version ≥ 1, ParseUUIDPipe)
 → JwtAuthGuard → CsrfGuard
 → controller: ChangeTaskStatusCommand { actorId, projectId, taskId, to, expectedVersion }
 → ChangeTaskStatusUseCase.execute
     uow.run(async () => {
       member = membershipQuery.findForShare(projectId, actorId)  ?? throw ProjectNotFound   // 404
       project = projectRepo.getSummary(projectId); project.assertNotArchived()               // 409
       ProjectPermissions.assert(member.role, 'task:change-status')                           // 403
       task = taskRepo.get(projectId, taskId) ?? throw TaskNotFound                          // 404
       task.changeStatus(TaskStatus.from(to), actorId)   // VO rule → TASK_INVALID_TRANSITION 409; records TaskStatusChanged
       taskRepo.save(task, expectedVersion)              // conditional UPDATE → VERSION_CONFLICT 409
                                                         // + recorded events → activity_logs (same tx)
     })
 → TaskResponseDto (new version) → web optimistic update / rollback on 409
```
AC03 (invalid transition → DB unchanged), AC04 (two same-version updates → one 200, one 409), AC05 (forced failure
writing the activity row rolls back the task) are integration tests of this flow.

## 4. Testing strategy (book ch. 10)
Domain model → **testing pyramid**: many fast unit tests on aggregates, VOs, domain services (no DB, no Nest); use cases
with in-memory fake ports; fewer integration tests (real PostgreSQL/Redis via Testcontainers) for repositories, UoW,
outbox, concurrency; few e2e. Name tests as UL scenarios.

## 5. Enforcement
dependency-cruiser in CI: domain → nothing framework/infrastructure/application; application → no infrastructure/
presentation; no cross-context deep imports; no cycles. Negative fixtures prove it fails (AC14).
