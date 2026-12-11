# AI usage log

Claude Code appends one entry per subpart (see the `subpart-workflow` skill). The author adds a summary on top in Q4.

Format:

```
## <ID> — <title>
- Produced by AI: …
- Verified how: tests / docs read / manual check …
- Corrected: …
- Rejected and why: …
```

## Setup — plans, CLAUDE.md, skills (2026-12-09)
- Produced by AI: CLAUDE.md, `.claude/skills/*` (workflow + distilled references from the assignment's reading list), `docs/plans/*`, `docs/decisions.md`.
- Verified how: references were written after reading the official pages (links in each note); open questions were decided by the author (see `docs/decisions.md`).
- Corrected: FSD layer names changed from the assignment's `views` to the official `_app`/`_pages` (author's decision #12).
- Rejected and why: —

## Setup v2 — aligned with Learning Domain-Driven Design (2026-12-09)
- Produced by AI: book notes (`learning-ddd-khononov.md`), rewritten backend skill, design/backend/worker plans, decisions #8 (revised) and #16–#20, `docs/CHANGES.md`.
- Verified how: the whole book (chapters 1–11 fully, 12–15 and Appendix A for relevant parts) was read and compared with v1 point by point.
- Corrected: multi-aggregate transactions (member removal, project + owner), manual audit-log calls, missing subdomain/UL/context-map work.
- Rejected and why: event sourcing for tasks (learning curve, needs projections — ADR 0009); transaction scripts for supporting modules (assignment requires the hexagonal domain structure — decision #16).

## D0 — Event storming (written)
- Produced by AI: `docs/event-storming.md` (events, timelines, 18 pain points, pivotal events, three process-level diagrams, read models, context grouping, learned terms, §4 coverage table) and `docs/review-notes/D0.md`.
- Verified how: re-read assignment §4 (plus §5, §7, §8, §10 where they state rules) and the book notes for ch. 2, 6, 9, 12 (no PDF in `docs/books/`); checked each §4 rule against the coverage table; parsed all 12 Mermaid blocks with the `mermaid` package (12/12).
- Corrected: — (awaiting the author's review). Before drafting, the author chose Mermaid, one Task Status Changed event, Identity in the big picture only, and open rules as pain points.
- Rejected and why: Whiteboard artifact (not diffable); per-transition status events (kept as mentor question Q3); an "activity entry recorded" event (technical echo of other events, decision #17).

## D1 — Subdomains, ubiquitous language, bounded contexts, context map
- Produced by AI: `docs/ubiquitous-language.md` (glossary, User vs member, 88 scenarios, O1–O7), `docs/architecture.md` §1–6, decisions #40–#41, plain-language rewrite of `docs/plans/00-design.md`.
- Verified how: re-read book notes (ch. 1–4, 6, 9) and the five Fowler bliki pages live; mapped every §4 rule to an aggregate/use case/policy and a scenario (architecture.md §6); Mermaid parsed (1/1).
- Corrected: plan file rewritten after the author found it unreadable; scenarios as tables, Login wording and import = supporting chosen by the author before writing.
- Rejected and why: Gherkin blocks (three times longer); renaming the Member role to Contributor (differs from the assignment).

## D2 — Architecture diagrams and module structure
- Produced by AI: `docs/architecture.md` §7–12 (context, containers, module table, dependency rules, FSD map, five flows), wording fix in decision #12.
- Verified how: re-read Cockburn, Uncle Bob, FSD overview/layers/Next.js guide live and book notes ch. 8, 10; 9/9 Mermaid blocks parse.
- Corrected: decision #12's reason (the FSD guide doesn't mention `views`).
- Rejected and why: task board as a widget (not reused, FSD layers reference); more features for single-page forms (members, import, comments stay in their pages).

## D3 — Database design (ERD)
- Produced by AI: `docs/erd.md` (ERD, table ↔ aggregate map, 12 tables, delete rules, indexes, assignee safety-net analysis, E1–E4), decisions #52–#54, matching updates in architecture and glossary.
- Verified how: re-read PostgreSQL 19 docs (constraints, partial indexes, UUID functions, pg_trgm, enums) and TypeORM migrations page live; checked every FK has a delete rule and every index a query; Mermaid parses.
- Corrected: login lock moved from User to a per-email table (author's choice); comment limit 2000 (author's choice, not the suggested 5000).
- Rejected and why: PostgreSQL enum types (values can't be removed); FK/trigger safety net for assignees (breaks #8, #17); full-text search (author chose substring search).

## D4 — API draft and error rules
- Produced by AI: `docs/api.md` (basics, types, error rules and codes, all §8 endpoints, filters, cookies, A1–A4), decisions #59–#61.
- Verified how: re-read NestJS OpenAPI introduction and OWASP REST Security cheat sheet live; checked all 21 endpoints of assignment §8 are present with request/success/error shapes.
- Corrected: found that decision #33 over-promised (register can't hide existing emails) → A2.
- Rejected and why: separate import report endpoint (author chose paged report inside progress); 403 for Admin vs Owner (one rule, one code: 409).

## D5 — Architecture decision records
- Produced by AI: ADRs 0001–0010 + index with assignment coverage, decisions #66–#70, outbox `processed_at` in ERD, architecture updates.
- Verified how: searched the assignment for every "choose / document / explain / justify" item and mapped each to an ADR or decision; re-ran diagram checks.
- Corrected: found the lost-job gap in the queue design (Redis persistence not planned, outbox didn't cover jobs lost inside Redis) → #66.
- Rejected and why: microservices (one team, distributed transactions); per-flow recovery sweeps (more code than one outbox re-send); event sourcing (ADR 0009).

## I1 — Monorepo skeleton
- Produced by AI: pnpm workspace (root scripts, configs, lockfile), `apps/api` (health endpoint), `apps/worker` (standalone context), `apps/web` (one page), `packages/backend-core` and `packages/contracts` placeholders, one test per package, ESLint/Prettier/TS configs, README, CLAUDE.md §6.
- Verified how: re-read pnpm workspaces/docker/settings, Nest first steps/standalone/SWC recipe, Next.js installation and Vitest projects pages live; checked peer ranges with `npm view`; ran install → lint → typecheck → test → build in a clean copy with `--frozen-lockfile` (exit 0); started the built API and worker by hand.
- Corrected: TypeScript 7 → 6.0.3 (lint tooling peers); Next ESLint rules were running on backend files → scoped to `apps/web`; test used `any`-typed `getHttpServer()` → typed `INestApplication<Server>`.
- Rejected and why: ESLint 9 (end-of-life); Nest CLI/webpack build (more to explain than `tsc`); root Vitest projects config (packages should declare their own deps); allowing `@swc/core`'s install script (not needed).

## I2 — Dockerfiles
- Produced by AI: three multi-stage Dockerfiles (api, worker, web), the lab-only single-stage Dockerfile, `.dockerignore`, Next standalone config, `files` field in packages, README/CLAUDE.md commands.
- Verified how: re-read Docker multi-stage and cache docs, pnpm docker/deploy docs, Next.js standalone docs and the with-docker example live; built all four images on Docker Desktop; ran them (health `200`, `healthy`, uid 1000 vs root in the naive one, `docker stop` 0.4 s exit 0); checked the api runtime image has no dev tools or sources; proved the install layer is cached after a source change; tested `pnpm deploy` with a workspace dependency in a scratch copy.
- Corrected: a sed-generated worker Dockerfile had the `apps/api` manifest line replaced by a duplicate (found by diffing against api, fixed); first cache test was confounded by an earlier identical build and a regex that missed single-digit steps, redone with a unique change.
- Rejected and why: alpine (musl and native modules), corepack (being removed from Node; pnpm docs recommend the pnpm image), a shared `deps` stage (harder to explain), whole-monorepo install per image (slower).

## I3 — Compose (prod-like + dev override)
- Produced by AI: `compose.yaml`, `compose.dev.yaml`, minimal Nginx config, Dockerfile `deps`/`dev` stages, zod env validation in api/worker/web, `migrate` stub, worker heartbeat, README/CLAUDE.md/decision #74; removed non-critical comments from I1–I3 files on the author's request.
- Verified how: re-read Compose startup order, merge, networking and volumes docs, postgres/redis Docker Hub pages and BullMQ "going to production" live; ran the stack (all healthy, only Nginx published, Redis settings read back, network isolation, uploads permissions, fail-fast with bad env, graceful stop) and the dev stack (source edits reloaded through Nginx in ~4 s).
- Corrected: Next.js keeps serving when `register()` throws → explicit `process.exit(1)`; bracket `process.env['NEXT_RUNTIME']` defeated the build-time replacement → dot form; `nest start --watch` couldn't stop the old process without `ps` in the slim image → `procps` in the dev stage; a test used `expect.objectContaining` (an `any`) → rewritten.
- Rejected and why: Compose Watch (bind mounts work and are simpler to explain); `internal: true` network now (complicates dev ports); tsx for dev (no decorator metadata). The author also discarded uncommitted work another session had made for the same scope, before this subpart started.

## I4 — Nginx edge + per-IP auth rate limit
- Produced by AI: Nginx template and snippets (rate limit, JSON 429/413, security headers, request id, `resolve` upstreams, dev websocket snippet), Compose env for Nginx, backend `trust proxy` + request-id middleware, `scripts/check-rate-limit.sh`, runbook lab 9 stub.
- Verified how: re-read limit_req, upstream, core (resolver), headers, proxy and map module docs, the nginx Docker Hub page and the OWASP HTTP headers cheat sheet live; ran `nginx -t`, read the rendered config, ran the check script (11/11), inspected headers and access log, tested body limits, and forced a backend IP change to prove the `resolve` upstream follows it without restarting Nginx.
- Corrected: a regex location would have been bypassable through `/auth/LOGIN` and `/auth/login/` (Express routes both) → `~*` and `/?$`, proven by the script; Nginx's 413 was an HTML page although `docs/api.md` requires the JSON envelope → `@payload_too_large`; a first IP-change test was inconclusive (Docker reused the address) and was redone.
- Rejected and why: one zone per endpoint (no extra protection); `if ($request_method)` inside the location (the empty-key map is the documented way); HSTS and a full CSP now (no HTTPS; Next.js needs nonces).

## I5 — CI skeleton
- Produced by AI: `.github/workflows/ci.yml` (frozen install + lint), decision #75, plan/CLAUDE.md updates.
- Verified how: re-read pnpm CI, setup-node, pnpm/action-setup, GitHub concurrency and security-hardening docs live; checked latest action versions with `gh api`; `actionlint` 1.7.12 clean; ran the same commands in a clean copy.
- Corrected: —
- Rejected and why: the full CI from assignment §9 (the author chose lint only, #75; AI pointed out the deviation first); `pnpm/setup` (less explicit than `action-setup` + `setup-node`).

## I6 — Architecture lint (backend + FSD)
- Produced by AI: `.dependency-cruiser.cjs` (10 rules), `steiger.config.js`, ESLint FSD import rule + `@/` alias, 14 fixtures and `check.sh`, `lint:arch`/`test:arch` scripts.
- Verified how: re-read dependency-cruiser rules/CLI/options docs, Steiger README and FSD public-API and Next.js pages live; probed Steiger with `_app`/`_pages` in a scratch tree before configuring it; checked that `.js` imports resolve to `.ts` files (otherwise rules match nothing); ran all fixtures (14/14) and a real-code violation in `backend-core`.
- Corrected: `enhancedResolveOptions.extensionAlias` isn't a valid option (resolution worked without it); Steiger fixtures were first run on the wrong folder (fixture root instead of `src`), which also made a "no typo" check pass vacuously; the runner first printed an unrelated Steiger line.
- Rejected and why: `eslint-plugin-boundaries` (dependency-cruiser was planned and maps 1:1 to the architecture table); presentation → domain ban (error mapping needs domain error types).
- Review round 1: the user pasted a review listing four depcruise gaps (built-ins, deny-list, unresolvable imports, presentation → domain); AI closed each with a rule and a fixture.

## B1 — API bootstrap: config, logging, errors, OpenAPI, health
- Produced by AI: `DomainError` (backend-core), config module, request context (ALS), validation pipe, error mapping + filter, nestjs-pino logging with redaction, OpenAPI setup + writer script, health live/ready, contracts generation script, test helper and specs, decisions #76–#79.
- Verified how: re-read Nest request lifecycle, exception filters, lifecycle events, validation, OpenAPI (intro + CLI plugin) and ALS recipe, OWASP Logging cheat sheet, nestjs-pino README and openapi-typescript docs live; read the installed `ValidationPipeOptions`, pino-http `customProps` and nestjs-pino async params; e2e tests for the Done-when checks; `contracts:check` proven to fail on a tampered file; lint run with no `dist/` (CI case).
- Corrected: an import cycle (`openapi.ts` ↔ `configure-app.ts`) → `api-prefix.ts`; a generated redact list replaced by a literal one; `DomainError.details` typed as a record (no cast); depcruise couldn't resolve workspace packages (exports ignored by default) and rejected domain specs.
- Rejected and why: Swagger CLI plugin (needs Nest CLI build); Nest JSON console logger (no redaction); project references and source conditions for backend-core (author chose build-first); contracts check in CI or lint (author: CI untouched).
- Review round 1: the author asked for shared constants in one file; AI counted usages and moved the two used in 3+ files (`API_PREFIX`, `ENV`) to `apps/api/src/constants.ts`. An earlier attempt to flatten the backend layout was reverted at the author's request and is not part of B1.

## B2 — Persistence foundation
- Produced by AI: aggregate/event/value-object building blocks, UnitOfWork port + TypeORM adapter (ALS), repository base writing events to activity/outbox, first migration (activity + outbox, append-only trigger), Testcontainers harness and integration tests, api persistence module, DB readiness, migrate and seed scripts, decisions #80–#81.
- Verified how: re-read TypeORM 1.x transactions, data source options, 0.3→1.0 upgrade guide and migrations pages, PostgreSQL 19 isolation/locking/trigger docs and Testcontainers Node docs live; read TypeORM's installed `DataSource` types and Postgres query runner (`[rows, rowCount]` for UPDATE); ran integration tests on PostgreSQL 19; broke the UoW on purpose to see the rollback tests fail; ran the compose stack (migrate → backend, ready 200, seed, second migrate is a no-op).
- Corrected: backend-core had `types: []` (no Node types for infrastructure); unit config would also have picked up `*.int.spec.ts`; ready as a thrown 503 would have become 500 through the filter.
- Rejected and why: `@nestjs/typeorm` (not needed); migration globs (differ between src and dist); a Redis test helper now (no Redis user before W1); a large test matrix (author asked for light tests).
- B2 review round 1 (author's request): moved backend-core specs into `tests/` mirroring `src/`, renamed `src/testing` → `test-setup`, adjusted Vitest/tsconfig/depcruise; verified with lint, typecheck, unit, int and arch tests.

## B3 — Identity domain + persistence
- Produced by AI: Identity domain (User, Email, DisplayName, PasswordPolicy, RefreshSession, LoginLock), ports, plain-SQL repositories, Argon2id hasher, login throttle adapter, migration, 4 small test files.
- Verified: lint, typecheck, unit tests, `pnpm test:int` (9) against real PostgreSQL, including the concurrent same-email registration and the 5-fails lock.
- Corrected: B2 repository test now inserts a real user because of the new `actor_id` FK; plan's "family id" dropped to match the ERD and #47.
- Rejected: TypeORM entity classes (author chose plain SQL, #84); breached-password check (author: over-engineering, #85); exponential lock (author switched to a fixed 1-minute lock, #83).

## B4 — Auth use cases + HTTP
- Produced by AI: Register/LogIn/Refresh/LogOut/GetMe use cases, SessionStarter, jose token issuer, global AuthGuard (Origin + access token + signed CSRF), cookies, auth controller + DTOs, env/compose additions, AC01 integration test.
- Verified: lint, typecheck, unit tests, `pnpm test:int` (AC01 green against real PostgreSQL), Docker stack through Nginx with curl (register → me → refresh → logout, cross-origin 403), logs scanned for secrets, rate-limit script.
- Corrected: `migrate`/`seed` failed in Docker because they loaded the full API env; they now load only `DATABASE_URL`. Register test used an email with spaces, which the DTO's `@IsEmail` rejects.
- Rejected: refresh cookie SameSite=Strict from the plan (api.md/ADR 0006 say Lax, #86); separate auth and CSRF guards (one guard keeps the order explicit).

## F1 — FSD skeleton, providers, shared UI
- Produced by AI: web skeleton (layers, layouts, pages), Tailwind v4 + shadcn setup, brand theme, QueryClient provider, decision #89.
- Verified: lint (incl. Steiger), typecheck, next build, Docker prod build through Nginx, dev hot reload.
- Corrected: the shadcn CLI added the `cn` package — first removed by mistake, then confirmed as shadcn's official package and kept;
  `providers` segment renamed after a Steiger error; default neutral look replaced by a brand theme at the author's request.

## F2 — API client, auth refresh, server client
- Produced by AI: `src/api/{api-error,browser-fetch,browser-client,server-client}.ts`, refresh unit tests, decisions #92–93.
- Verified: unit tests (5 parallel 401s → 1 refresh), lint, typecheck, next build; openapi-fetch source checked for how it calls `fetch`.
- Not yet verified against the live API (no caller before F3/F4).

## F3 — Auth screens & session
- Produced by AI: login/register screens (RHF + Zod), `entities/user`, header widget with user menu and logout, `proxy.ts`, form helpers, Playwright config + auth e2e test, decision #94.
- Verified: lint, typecheck, unit tests, `next build`, Playwright e2e against the dev compose stack, production `next start` headers, screenshots at desktop and mobile width.
- Corrected: shadcn's Sonner wrapper pulled in `next-themes` (removed, fixed light theme); the e2e test first matched Next's route announcer as `role=alert` and two "Projects" headings.
- Rejected and why: `access_token` as the proxy check (expires after 15 min, #94); `?next=` return URL (more code, not needed yet); e2e test of 429 (would trip the rate limit).

## B5 — Project aggregate & permissions
- Produced by AI: Project aggregate with Member entities, value objects, role table, events, errors, one test file.
- Verified: unit tests (role table + rule scenarios), lint incl. dependency-cruiser, typecheck.
- Simplified on purpose: ids as strings and `Role` as a type instead of value-object classes; `ProjectDetailsChanged` (glossary name) instead of the plan's `ProjectRenamed`.

## B6 — Projects & membership
- Produced by AI: projects migration, UserDirectory (Identity OHS) + ACL adapter, project repository and queries, 8 use cases, controllers + DTOs, seed, one integration test, regenerated contracts.
- Verified: lint (dependency-cruiser caught a cross-context import of `AuthenticatedRequest`, fixed), typecheck, unit + integration tests on real PostgreSQL, contracts check, migration + seed on the dev stack, a login + list call through Nginx.
- Corrected: B2 repository test needed a project row after the new FK; `authorize` made public so AddMember checks the role before the email lookup.

## F4 — Projects UI
- Produced by AI: project entity, projects list with URL filter/pagination, create/edit/archive dialogs, project page with sidebar, login demo-accounts cheatsheet, shared form-error helper, API error-details alignment, e2e test.
- Verified: lint, typecheck, build, unit tests, 2 Playwright tests against the dev stack, screenshots as Owner and Viewer.
- Corrected: a URL helper exported from a client file was called by a server component (moved to a plain module); optional query param under `exactOptionalPropertyTypes`.

## F7 — Members management
- Produced by AI: project shell (sidebar + tabs layout), members page, role select, add/remove dialogs, member entity,
  members e2e test.
- Verified: lint, typecheck, unit tests, build, 3 Playwright tests, screenshots as Owner/Admin/Viewer.
- Corrected: e2e locator `Role` matched the row selects too (scoped to the dialog).

## B7 — Task aggregate
- Produced by AI: Task aggregate, status table, title/description/due-date VOs, errors, events, AssigneeEligibility, tests.
- Verified: 16-pair transition table test, VO limit tests, lint (incl. depcruise), typecheck.
- Corrected: lint `require-await` in a test fake.

## B8 — Tasks persistence + use cases
- Produced by AI: tasks migration, repository (conditional UPDATE), queries, FOR SHARE access adapter, use cases,
  integration tests (AC03–AC06, removal race).
- Verified: 14 integration tests on real PostgreSQL, lint/depcruise, typecheck, all unit tests, migration on the dev stack.
- Corrected: AC04 first failed (stale request got TASK_INVALID_TRANSITION) → client version now checked before the
  domain rule; depcruise caught tasks importing projects internals → via projects' public index; an F4 type error in
  `api-error.ts` found by the full typecheck.

## W1 — Worker bootstrap & lifecycle
- Produced by AI: worker config/logging/persistence/Redis modules, shutdown sequence, Redis Testcontainers helper, dev
  Dockerfile fix.
- Verified: BullMQ v6 docs read (connections, production, graceful shutdown); lint, typecheck, tests; `docker compose
  stop worker` → exit 0 with the close sequence in the logs.
- Corrected: duplicate TypeORM copy (worker's own dependency resolved with ioredis) → removed; build tsconfig pinned to
  `src`; dev image couldn't find backend-core's `dist` → built in the image like the api.

## W2 — Outbox relay
- Produced by AI: relay (batch + poll loop + backoff), queues module, producer Redis connection, integration tests,
  ADR 0005 note.
- Verified: integration tests with real PostgreSQL and Redis; end-to-end member removal on the dev stack.
- Corrected: BullMQ waits instead of failing while Redis is down → relay checks the connection first.
- Rejected by the author: comments in code — all comments removed project-wide.

## W3
- AI produced: `UnassignTasksOfRemovedMember` policy, `findIdsAssignedTo`, `ProcessMessage` + `markProcessed`,
  `BullMqConsumer`, BullMQ job retry options, worker `ProjectManagementModule` wiring, 3 integration tests.
- Verified: lint, typecheck, unit tests, backend-core integration tests (19), and on the dev stack removing a member
  unassigned their task with one activity row and a processed outbox row.
- Corrected: nothing after the first run.
- Rejected: one transaction for all tasks (breaks one aggregate per transaction, #8); BullMQ code in the worker (all
  queue code stays in backend-core).

## B9
- AI produced: task list query (filters, search, sort with tie-breaker, paging), `ListTasks`, tasks controller + DTOs,
  module wiring, contracts regeneration, HTTP integration tests (AC02, AC03, AC04, AC06, AC15).
- Verified: lint, typecheck, unit tests, both integration suites, contracts check, live calls through Nginx.
- Corrected: OpenAPI examples needed `summary`; summary mapping without unused vars; restored import paths broken by an
  undone IDE folder move.
- Rejected: separate assign endpoint and due-date range filter (not in `docs/api.md`).

## B10
- AI produced: `DemoTaskSeeder` (bulk SQL), seed script step, `docs/performance.md` with measured plans.
- Verified: lint, typecheck, unit tests; seed run twice on the dev stack (9998, then 0); all timings from real
  `EXPLAIN (ANALYZE, BUFFERS)` runs pasted, not estimated.
- Corrected: nothing.
- Rejected: `pg_trgm` and extra sort indexes (measured, not needed at 10k).

## F5
- AI produced: task entity (types, URL filter mapping, query keys/options, card/row/badges), project page SSR prefetch +
  hydration, toolbar (search, filters, sort, board/list), board columns, paged list, AC07 Playwright tests.
- Verified: lint, typecheck, unit tests, `next build`, 5 Playwright tests, SSR HTML check with curl, screenshots.
- Corrected: `prefetchQuery` (deprecated in 5.108.7, spotted by the user) → `queryClient.query().catch`; filter updates
  via `router.replace` lost quick changes → `history.replaceState`; 4xx retries hid "Project not found"; parallel e2e
  hit the auth rate limit → serial; cross-entity import → `helpers/initials.ts`.
- Rejected: Zustand for filters (URL is the state, AC07).

## F6
- AI produced: create/edit/delete task UI, task details page, optimistic `useChangeTaskStatus`, status select, dnd-kit board,
  AC08 Playwright test, Playwright saved member session.
- Verified: lint, typecheck, unit tests, arch tests, `next build`, 7 Playwright tests, a mouse drag on the dev stack with screenshots.
- Corrected: e2e waited on a heading that the board card also has → wait for the URL; direct PATCH in the test needed the `Origin`
  header (same-origin CSRF check); the suite hit the Nginx auth limit → saved session instead of a login per test.
- Rejected: `@dnd-kit/react` (0.x, not stable), raising the Nginx limit for tests.
- Review round 1: copied constants in DTOs and SQL replaced by domain exports; OpenAPI unchanged, all tests green.
- Review round 2: `AppForm` / `FormDialog` / `EmailField` / `PasswordField`; 7 forms moved; AC07 filter test race fixed.
- Review round 3: write calls moved to `entities/*/api/*-api.ts` functions; 13 call sites use them.
- Review round 4: `API_PATHS` constant file; typo still caught by typecheck (tested).
- Review round 5: components reach the query client only via `useQueryClient()` (3 files).

## B12
- AI produced: `FileStorage` port + filesystem adapter, Attachment aggregate (type by magic bytes + extension, size, name
  sanitizing), 4 use cases, SQL repository/queries, migration, controller with multer limit, AC09 integration tests,
  written-out manual orphan cleanup in ADR 0005.
- Verified: lint, typecheck, unit + arch tests, backend-core and api integration tests (5 new AC09 tests); on the dev
  stack through Nginx with curl (PDF 201, renamed .exe 400, 11 MB 413, download headers).
- Corrected: env unit test expected the old defaults (added `UPLOADS_DIR`).
- Rejected: `file-type` library (3 signatures by hand are enough), streaming uploads (10 MiB fits in memory), list pagination.

## B14
- AI produced: Imports context (`imports/csv-import`): `Import` process manager aggregate, file rules, `RequestImport`,
  `GetImportProgress`, csv-parse reader, SQL adapters, migration, controller (202 + Location), 3 integration tests.
- Verified: lint, typecheck, unit + arch tests, backend-core and api integration tests (no Redis in the test → still 202 with
  an outbox row).
- Corrected: raw BOM character in a regex (lint) → `﻿`; `PageQueryDto` moved to `http/` (cross-context lint);
  dev containers rebuilt for the new dependency; module renamed `imports/imports` → `imports/csv-import` (user).
- Rejected: streaming CSV parse (10 MiB fits in memory), a stored `processed` column (it is succeeded + failed).

## W4
- AI produced: `ProcessImport` (batches of 500, one transaction each, rights re-check, claim rows with `ON CONFLICT DO
  NOTHING`, exact counters, cursor), PM `readImportedTask`/`addImportedTask`, `Task.importId`, worker imports consumer
  with retries-exhausted → FAILED, `pnpm gen:csv`, AC10 integration test.
- Verified: lint, typecheck, unit + arch tests, integration tests (AC10 incl. a second run that changes nothing), a 10k
  import through Nginx on the dev stack.
- Corrected: `import_rows.task_id` FK made deferrable (row claimed before its task in the same transaction); worker env
  test; lint on `any` from streams/BullMQ.
- Rejected: streaming parse per batch (file ≤ 10 MiB, read once), a separate `import_row_id` on tasks (`import_rows.task_id` is enough).

## F10
- AI produced: import page (form feature, progress card with polling, counters, paged report), `entities/import`,
  Import tab for Owner/Admin, Owner Playwright session, `import.e2e.ts`.
- Verified: lint, typecheck, unit tests, `next build`, Playwright 9/9 (new test checks counters, report rows and that no
  poll happens after the final status), screenshots at 1280 and 375 px during and after a 10k import.
- Corrected: shadcn Progress import style (lint), number formatting in the progress line; `pnpm lint` now runs
  `next typegen` first, so a fresh clone (and CI) has the `PageProps` types.
- Rejected: loading the whole report into the browser (up to 10 000 rows).
