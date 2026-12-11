# Part B — Backend (NestJS, DDD + ports & adapters)

Skill: `backend-hexagonal-ddd` (primary reference: `learning-ddd-khononov.md`).
Names of classes, events, errors and tests come from `docs/ubiquitous-language.md`; tests follow the testing pyramid (book ch. 10). Every subpart keeps `pnpm lint` (incl. dependency-cruiser) green and adds its tests.
OpenAPI is updated in the same subpart as the endpoint; `packages/contracts` is regenerated (from B1 onwards).

---

## B-A · Platform foundation (stage 2)

### B1 — API bootstrap: config, logging, errors, OpenAPI, health `[x]`
**Depends on:** I4
**Read first:** NestJS request lifecycle, validation, exception filters, lifecycle events, OpenAPI intro,
async-local-storage recipe; OWASP Logging cheat sheet.
**Scope:**
- [ ] Config module: zod-validated env (fail fast), typed config service.
- [ ] Structured JSON logger (pino or Nest logger + JSON) with `requestId`, `userId` when known; redaction of
  `authorization`, `cookie`, `set-cookie`, `password`, `token` fields.
- [ ] ALS context (requestId, actor) set by middleware.
- [ ] Global `ValidationPipe({ whitelist, forbidNonWhitelisted, transform })`, explicit conversion policy.
- [ ] `DomainError` base (in backend-core shared kernel) + global filter → `{ code, message, requestId, details? }`; unknown
  errors → 500 `INTERNAL` without stack; HttpExceptions mapped too.
- [ ] OpenAPI at `/api/v1/docs` (dev) + JSON at `/api/v1/openapi.json`; `pnpm contracts:generate` writes types into
  `packages/contracts` (openapi-typescript or equivalent); CI check "contracts up to date".
- [ ] `/api/v1/health/live` and `/api/v1/health/ready` (ready checks DB + Redis once they exist); `enableShutdownHooks`.
**Done when:** e2e test: unknown field → 400 envelope with requestId equal to the `X-Request-Id` header; 404 route → envelope;
logs contain no cookie values.
**Review focus:** filter mapping table; logger redaction.

### B2 — Persistence foundation: DataSource, migrations, UoW, test harness, seed runner `[x]`
**Depends on:** B1
**Read first:** TypeORM transactions, migrations (setup/generate/run/revert), data source options; PostgreSQL transaction
isolation; Testcontainers for Node docs.
**Scope:**
- [ ] TypeORM DataSource (no `synchronize`), pool settings, `migrations` dir, CLI data source file.
- [ ] `migrate` compose service runs `migration:run` and exits 0; backend/worker `depends_on` it with
  `service_completed_successfully`.
- [ ] `UnitOfWork` port (backend-core application) + TypeORM adapter with ALS-held transactional EntityManager;
  `BaseTypeOrmRepository.manager()` helper.
- [ ] Integration test harness: Testcontainers PostgreSQL (Redis helper moved to W1, first Redis user), migrate up once per suite, truncate between tests;
  tests independent of order.
- [ ] Test: UoW rollback (two inserts, throw → none persisted); nested `run` reuses the same transaction.
- [ ] Migrations up → down (all) → up on fresh DB, as an integration test (not CI, #75, #81).
- [ ] Seed runner skeleton (`pnpm seed`), idempotent, data added by later subparts.
- [ ] Shared-kernel building blocks in backend-core (technical, not a DDD shared kernel between teams): `AggregateRoot`
  base (id, version, `recordEvent()`, `pullEvents()`), `DomainEvent` base (name, occurredAt, actorId, aggregateId,
  projectId?), `ValueObject` helper for equality.
- [ ] Event persistence in the UoW (decision #17, P4): after the aggregate's conditional UPDATE/INSERT, the repository base
  appends its pulled events to `activity_logs` and the public ones to `outbox_messages` **in the same transaction**;
  migrations for both tables (activity immutable: trigger rejecting UPDATE/DELETE).
- [ ] Tests: aggregate save + events are atomic (forced failure on event insert → aggregate change rolled back).
**Done when:** `pnpm test:int` green; `docker compose up` runs migrate then backend.
**Review focus:** how a repository finds the transactional manager; why events can't be forgotten or lost.

## B-B · Identity (auth slice — stage 3)

### B3 — Identity domain + persistence `[x]`
**Depends on:** B2
**Read first:** book ch. 1 (identity is a generic subdomain → proven libraries, no invention), ch. 6 (VOs, aggregates);
OWASP Password Storage, Authentication cheat sheets.
**Scope:**
- [x] Domain: `User` aggregate, `Email` VO (trim + lowercase normalization, format check), `PasswordPolicy`,
  `RefreshSession` (hashed refresh, expiresAt, endedAt + endReason, replacedBy; no family id: reuse ends all of the User's sessions, #47), domain errors.
- [x] Ports: `UserRepository`, `RefreshSessionRepository`, `PasswordHasher`, `TokenIssuer`, `Clock`, `LoginThrottle`.
- [x] Adapters: repositories with plain SQL + row→domain mapping (#84); Argon2id hasher (OWASP params); migration for `users`,
  `refresh_sessions`, throttle storage (P2) with unique normalized email; the same migration adds the FK
  `activity_logs.actor_id → users` (created without it in B2, #80).
- [x] Unit tests (VOs, session rotation rules) + integration tests (unique email race → one wins).
**Done when:** tests green; dependency-cruiser green.
**Review focus:** what is a VO vs entity here; where hashing happens.

### B4 — Auth use cases + HTTP (cookies, rotation, CSRF, per-account throttle) `[x]`
**Depends on:** B3
**Read first:** OWASP CSRF, Session Management, Authentication cheat sheets; NestJS guards; Express cookie options.
**Scope:**
- [x] Use cases: Register, Login, Refresh (rotate; reuse of an ended token → end all of the User's sessions, #47), Logout (revoke),
  GetMe.
- [x] Cookies: `access_token` (JWT ~15 min, HttpOnly, SameSite=Lax, Path=/, Secure in prod), `refresh_token` (opaque,
  HttpOnly, SameSite=Strict, Path=/api/v1/auth, Secure in prod), `csrf_token` (readable, signed — P5).
- [x] Guards: `JwtAuthGuard` (cookie), `CsrfGuard` on unsafe methods (header token vs HMAC + exact Origin +
  `Sec-Fetch-Site`), applied globally with `@Public()` opt-out for login/register/refresh (refresh still CSRF-checked
  via Origin + SameSite=Strict — document).
- [x] Per-account failed-login throttle (decision #6, P2): 5 failures in a row → 1 min lock (#83, built in B3); same generic error
  for unknown email and wrong password; timing-safe dummy hash for unknown email.
- [x] Rate-limited endpoints return Nginx 429 envelope; app throttle returns 429 `LOGIN_TEMPORARILY_LOCKED`.
- [x] OpenAPI + contracts; e2e (Supertest): AC01 full flow incl. old refresh rejected after rotation; logout revokes;
  CSRF missing → 403; logs contain no tokens.
**Done when:** AC01 e2e green.
**Review focus:** rotation/reuse detection; CSRF model; no token in logs.


## B-C · Projects & membership (stage 3)

### B5 — Project aggregate (with members) & permissions `[x]`
**Depends on:** B4
**Read first:** book ch. 6 (aggregates, value objects, domain services, domain events), ch. 2 (UL); Fowler DDD_Aggregate.
**Scope:**
- [x] `Project` aggregate root with `Member` entities inside (P1): VOs `ProjectName`, `ProjectDescription`; `Role` is a
  string union; ids are plain strings (as in Identity). Commands: `create(owner)`, `changeDetails`, `archive(actor)`,
  `addMember(actor, userId, role)`, `changeMemberRole(actor, userId, role)`, `removeMember(actor, userId)`. Invariants:
  exactly one Owner; Owner can't be removed; Admin can't change the Owner or grant Owner/Admin; Member/Viewer can't
  manage members; archived → no change.
- [x] Domain events recorded by each command: `ProjectCreated`, `ProjectDetailsChanged`, `ProjectArchived`,
  `MemberAdded`, `MemberRoleChanged`, `MemberRemoved` (public).
- [x] Domain service `ProjectPermissions`: the assignment's role table as data + `can(role, action)` (used by other modules).
- [x] Unit tests as UL scenarios: permission matrix (table-driven, 4 roles × all actions) and the main invariants.
**Done when:** matrix + invariant tests green; domain has zero framework imports.
**Review focus:** why members are inside the aggregate (strong consistency test, book ch. 6).

### B6 — Projects & membership: persistence, use cases, HTTP `[x]`
**Depends on:** B5
**Read first:** book ch. 4 (ACL/OHS), ch. 6 (application layer, concurrency); PostgreSQL SELECT locking clause; NestJS custom providers.
**Scope:**
- [x] Migrations: `projects` (with `version`), `project_members` (unique(project_id,user_id), partial unique OWNER);
  FK `activity_logs.project_id → projects` (created without it in B2, #80).
- [x] `ProjectRepository` (loads project + members; save = conditional UPDATE on `projects.version` + member diff, events
  persisted by the UoW base from B2). `ProjectQueries.findRoleForShare(projectId, userId)` (read lock) for reads; commands
  check membership inside the aggregate (404 for outsiders).
- [x] Identity integration (P12): Identity exposes `UserDirectory` (open-host, published contract in Identity's
  `application/index.ts`); PM consumes it through an ACL adapter `IdentityMemberCandidates` (port `MemberCandidates`).
- [x] Use cases: CreateProject (one aggregate), ListMyProjects (query side), GetProject, UpdateProject (details or archive),
  ListMembers (query side), AddMember (by email), ChangeMemberRole, RemoveMember (records public `MemberRemoved` → outbox;
  unassignment happens later in W3 — decision #8).
- [x] Controllers + DTOs + OpenAPI; contracts regenerated. Concurrent membership edits → 409 (aggregate version).
- [x] Seed: 4 users (one per role) + 2 projects.
- [x] E2E: AC02 (outsider gets 404 by UUID; Viewer 403 on mutation), AC15 (archived → 409 on mutations, reads ok);
  activity rows exist for each change; outbox row exists after RemoveMember.
**Done when:** AC02 (project part) + AC15 (project part) green.
**Review focus:** where authorization runs; the Identity ↔ PM translation; which events are public.

## B-D · Tasks (stage 3)

### B7 — Task aggregate `[x]`
**Depends on:** B5
**Read first:** book ch. 6 (value objects with behaviour, aggregate commands, domain events).
**Scope:**
- [ ] `Task` aggregate: `TaskId`, `Title` (1–150), `Description` (≤ 5000), `TaskStatus` VO owning the transition table
  (forward chain, IN_REVIEW→IN_PROGRESS, DONE→TODO; else `TASK_INVALID_TRANSITION`), `Priority`, assignee `UserId | null`,
  `DueDate`, `version`, deleted flag. Commands: `create`, `edit`, `changeStatus`, `assign`, `unassign`, `delete`.
- [ ] Domain service `AssigneeEligibility` (reads project membership through a port — read only).
- [ ] Events: `TaskCreated`, `TaskEdited`, `TaskStatusChanged{from,to}`, `TaskAssigned`, `TaskUnassigned`, `TaskDeleted`.
- [ ] Unit tests: every allowed and forbidden transition (table-driven), VO limits (0/1/150/151 chars …), events recorded.
**Done when:** 100% of the transition table covered.
**Review focus:** where the transition table lives and how to add one (defense live task).

### B8 — Tasks persistence + use cases (incl. ChangeTaskStatus) `[x]`
**Depends on:** B6, B7
**Read first:** book ch. 5 (transactional behaviour, idempotency), ch. 6 (concurrency); PostgreSQL transaction
isolation; TypeORM transactions; skill §3 "Mandatory defense flow".
**Scope:**
- [ ] Migration `tasks` (+ checks, FKs, `version`, `deleted_at`).
- [ ] Repository: save = single conditional UPDATE (0 rows → reload → 404 or 409) + events via UoW.
- [ ] Use cases: CreateTask (assignee eligibility), EditTask (version; also assign / unassign, one PATCH per api.md),
  DeleteTask (soft, version), GetTask, ChangeTaskStatus (full flow, membership `FOR SHARE`).
- [ ] Integration tests: AC03 (invalid transition → DB unchanged), AC04 (two concurrent same-version updates → one ok, one
  409 — real parallel transactions), AC05 (forced failure writing the activity row → task unchanged), AC06 (assignee from
  another project rejected), membership-removal race test.
**Done when:** AC03–AC06 green at integration level.
**Review focus:** the UPDATE statement; how the race with membership removal is prevented.

### B9 — Tasks query side + HTTP `[x]`
**Depends on:** B8
**Read first:** book ch. 8 (commands vs read models; commands may return data).
**Scope:**
- [x] `TaskListQuery` port: pagination (`page`, `limit ≤ 100`, `items`, `total`), filters (status, priority, assignee;
  no due range — not in `docs/api.md`), search (ILIKE or `pg_trgm` — decide with EXPLAIN), sort (createdAt, dueDate, priority, title) **always + id
  tie-breaker**; reads tables directly into DTOs (no aggregate loading).
- [x] Controllers for tasks CRUD + `PATCH …/status` + assign (via `PATCH …/:taskId` `assigneeId`, as `docs/api.md`); OpenAPI with 409 examples; contracts regenerated.
- [x] E2E (Supertest): AC02 (Viewer can't modify task), AC03/AC04 via HTTP, AC06, AC15 (nested resources check project
  membership and task-belongs-to-project).
**Done when:** listed e2e green.
**Review focus:** stable ordering; nested resource checks; why queries skip aggregates.

### B10 — Seed 10k tasks + EXPLAIN ANALYZE `[x]`
**Depends on:** B9
**Read first:** PostgreSQL "Using EXPLAIN".
**Scope:**
- [x] Seed generator: ≥ 10 000 tasks across the 2 projects with varied status/priority/assignee/dates.
- [x] `docs/performance.md`: the main list query, `EXPLAIN (ANALYZE, BUFFERS)` before and after the index migration,
  plan explanation, N+1 example (assignee names) and how it's avoided.
- [x] Index migration(s) chosen from the measurement — none needed: B8's indexes confirmed (`docs/performance.md`).
**Done when:** before/after plans pasted with timings.
**Review focus:** does the index match filter + sort order + `deleted_at IS NULL`?

## B-E · Activity, comments, attachments (stage 5)

### B13 — Activity feed (query side) `[ ]`
**Depends on:** B6
**Read first:** book ch. 7 (audit log alternatives), ch. 8 (read models).
**Scope:**
- [ ] `GET /projects/:projectId/activity` paginated, newest first, stable order, optional entity filter; reads
  `activity_logs` (written by the UoW since B2) — no recorder service.
- [ ] Event → human-readable label mapping (in the UL) for the API response; metadata contains no secrets.
- [ ] No update/delete endpoints; test that the DB rejects UPDATE/DELETE on `activity_logs`.
**Done when:** e2e green.

### B11 — Comments `[ ]`
**Depends on:** B9
**Read first:** book ch. 6; ADR 0008 (the book would use a transaction script here — be ready to explain decision #16).
**Scope:**
- [ ] `Comment` aggregate (body VO, author, taskId, projectId), rules: edit/delete own; Owner/Admin delete any; Viewer none;
  task must belong to project (404 otherwise); archived → no mutations. Events `CommentAdded/Edited/Deleted`.
- [ ] Migration, repository, use cases (list = query side, create, edit, delete), controllers, OpenAPI.
- [ ] Tests: unit rules + e2e permissions.
**Done when:** e2e green.

### B12 — Attachments + storage port `[ ]`
**Depends on:** B9
**Read first:** book ch. 5 (transactional behaviour across two stores, compensation); OWASP File Upload + HTTP Headers
cheat sheets; NestJS file-upload docs; Node `fs` streams.
**Scope:**
- [ ] `FileStorage` port (`put(stream) → key`, `get(key) → stream`, `delete(key)`, `list()`), filesystem adapter on
  `uploads_data` (random keys, no user input in paths, resolved-path check against root).
- [ ] `Attachment` aggregate (metadata VOs: `FileName` sanitized for display, `MimeType` allowlist, `FileSize` ≤ 10 MiB).
- [ ] Upload: Nginx + multer limits, allowlist PDF/PNG/JPEG by extension **and** magic bytes.
- [ ] Compensation (book ch. 5, "DB + another store" is a distributed transaction): write file → save aggregate in UoW;
  DB failure → delete file; delete flow: mark deleted in DB → delete file; leftovers handled by W6 orphan cleanup.
  Document in ADR 0005.
- [ ] Download: authorization first, stream with `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`.
  Delete: uploader or Owner/Admin. Events `AttachmentUploaded/Deleted`.
- [ ] Tests: AC09 (forbidden type, oversize, spoofed extension rejected; outsider download → 404), compensation test.
**Done when:** AC09 green.
**Review focus:** path traversal impossibility; compensation order.

## B-F · Imports, API side (stage 5)

### B14 — Request import + outbox + progress endpoint `[ ]`
**Depends on:** B9, B12 (storage port), W2 (relay)
**Read first:** book ch. 9 (outbox, process manager), ch. 4 (conformist); BullMQ Job Ids & Deduplication pages.
**Scope:**
- [ ] Imports context: `Import` aggregate = **process manager** (states PENDING→PROCESSING→COMPLETED |
  COMPLETED_WITH_ERRORS | FAILED, counters total/processed/succeeded/failed, cursor = last processed row), events
  `ImportRequested` (public), `ImportBatchProcessed`, `ImportCompleted`, `ImportFailed`; `ImportRow` record.
- [ ] Migrations: `imports` (with `version`), `import_rows` (unique(import_id,row_number)).
- [ ] `POST /projects/:projectId/imports` (Owner/Admin, not archived — checked through PM's public application API):
  stream CSV to storage (≤ 10 MiB, UTF-8, header `title,description,priority` checked early), then **one transaction**:
  save `Import` (PENDING) → UoW writes `ImportRequested` to outbox → 202 `{ importId }`. DB failure → delete stored file.
  API never calls Redis (decision #10, P3).
- [ ] `GET /projects/:projectId/imports/:importId` → status, counters, error report (row numbers + messages, paginated).
- [ ] Tests: Redis stopped → POST still 202 and outbox row exists; outsider → 404; Member → 403.
**Done when:** listed tests green.
**Review focus:** what exactly is atomic; why 202 is honest here.
