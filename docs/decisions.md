# Decisions & deviations

Short list of every choice made with the author. Newest at the bottom of each section.
Formal reasoning lives in `docs/adr/`; this file is the quick human-readable index.
Main DDD reference: *Learning Domain-Driven Design* (Khononov) — notes in
`.claude/skills/backend-hexagonal-ddd/references/learning-ddd-khononov.md`.

## Decided by the author (2026-12-09)

| # | Topic | Decision |
|---|---|---|
| 1 | Review flow | Claude Code stops after **every subpart**. Changes are left **uncommitted**; the author reviews and commits. |
| 2 | Claude's role | Implements the subpart **and explains it** (`docs/review-notes/<ID>.md`: what, why, sources, how to change without AI, defense questions). |
| 3 | Order | **Feature by feature** (backend slice → its UI → review), following the mentor's 6 stages. Plans are still grouped by part. |
| 4 | Docs | Reference articles distilled into skill notes now **and** re-read live before each subpart. |
| 5 | Nginx rate limit | Per client IP (`$binary_remote_addr`), **auth endpoints only** (login, register, refresh). Nginx is the edge: client `X-Forwarded-For` is ignored/overwritten. |
| 6 | App-level limit | Backend also throttles **failed logins per account** (one account attacked from many IPs). |
| 7 | Limit values | Sensible defaults, configurable via env (`NGINX_AUTH_RATE`, `NGINX_AUTH_BURST`); 429 returns the API JSON error envelope. |
| 8 | Removing a member | Their tasks get **unassigned eventually**: `MemberRemoved` event → outbox → worker policy unassigns each task in its own transaction (with activity entries). *Revised: was "same transaction"; changed to follow the book's one-aggregate-per-transaction rule.* |
| 9 | 403 vs 404 | Non-member → **404** (existence hidden). Member without the needed role → **403**. |
| 10 | Import reliability | **Transactional outbox** (import + outbox row in one DB transaction, relay pushes to BullMQ). |
| 11 | Optional features | **Drag-and-drop board: yes.** Ownership transfer: no. Cloud deploy: no. |
| 12 | FSD layer names | Use the **official FSD Next.js guide**: `src/_app` and `src/_pages` (assignment's sample used `app`/`views`; the guide renames both FSD layers to `_app`/`_pages`). *Wording fixed in D2: the guide doesn't mention `views`.* |
| 13 | Contracts | `packages/contracts` is **generated from the backend OpenAPI**; CI fails if it is stale. |
| 14 | Tests | **Vitest** (+ Testcontainers for real PostgreSQL/Redis, Supertest, Playwright). |
| 15 | Language | All docs/plans/notes in **English**. |
| 16 | Business-logic pattern | **As the assignment says**: domain model + ports & adapters in **every** backend module. The book would use simpler transaction scripts for supporting parts (comments, attachments, activity); ADR 0008 records this so it can be discussed at the defense. |
| 17 | Activity / audit log | Aggregates **record domain events**; the persistence layer writes them to `activity_logs` in the **same transaction** automatically (can't be forgotten). Full event sourcing was considered and not chosen (ADR 0009). |
| 18 | Bounded contexts | **As the assignment says**: Identity, Project Management, Imports. *(The author wasn't sure; this is the assignment default. The book would start wider — Imports as a module of Project Management. Revisit at the D-stage review after event storming.)* |
| 19 | Import batches | **Batches of ~500 new tasks per transaction** — a documented exception to one-aggregate-per-transaction (new tasks have no concurrent writers). |
| 20 | Event storming | Add a written **event storming** step (D0) at the start of design: Claude drafts, the author corrects. |
| 21 | Unassign policy guard | Member-removed policy unassigns a task only if the person is **still not a member** and **still its assignee** (PP2). |
| 22 | Unassign policy vs concurrent edit | Policy re-reads the task and retries on version conflict; never overwrites a newer assignee (PP3). |
| 23 | Unarchive | **Not supported**: archiving a project is final (PP4). |
| 24 | Admin vs Admin | An Admin manages only Members and Viewers; only the Owner changes or removes Admins (PP5). |
| 25 | Owner's own role | Owner can't change their own role: always exactly one Owner (PP6). |
| 26 | Leaving a project | Members can't leave on their own; only Owner/Admin remove members (PP7). |
| 27 | Deleting a task | Same roles as editing: Owner, Admin, Member (PP8). |
| 28 | Viewer as assignee | **Allowed**: any project member may be the assignee; a role change to Viewer keeps assignments (PP9). |
| 29 | Bad CSV file | Size, type, header and encoding are checked at request (rejected, no import created); row errors are reported during processing (PP11). |
| 30 | Activity for imports | One *Task Created* activity entry per imported task, tagged with the import; the view may group them (PP12). |
| 31 | Orphan files | Remove the stored file if saving its details fails + orphan cleanup. The scheduled job (W6) was cut by #96: cleanup is a manual procedure described in ADR 0005. |
| 32 | Deleted task's comments/files | Hidden together with the soft-deleted task; no separate events (PP15). |
| 33 | Add member by email | Accepted that it reveals whether an email is registered (only Owner/Admin can try); log in reveals nothing (PP17). *Corrected in D4 (#63): register can't hide existing emails.* |
| 34 | Import vs revoked rights | Before each batch the import process re-checks the requester's role and project state; if rights are gone or the project is archived → import `FAILED` with a reason; already-imported tasks stay. *(was P7; PP13)* |
| 35 | Isolation level | READ COMMITTED + version check inside the UPDATE + `FOR SHARE` read lock on the actor's membership. *(was P9; PP16)* |
| 36 | Removal window | Accepted: until the unassign policy runs, a task may briefly show a removed member as assignee (Q1, confirms #8). |
| 37 | Imports context | Stays a **separate bounded context** as in #18, confirmed after event storming (Q2). The book's "start wide" option is noted in `docs/event-storming.md` §5. |
| 38 | Status event name | One *Task Status Changed* event (from → to), not one event per transition (Q3). |
| 39 | Project details | Owner **and Admin** may change project name/description; archiving stays Owner-only (Q5). |
| 40 | Glossary wording | "member" = person in a project, "**Member role**" = the role; **Activity** (not audit log/history); comment **Author**, attachment **Uploader**; **Log in / Log out** (not sign in). |
| 41 | Subdomain types | Core: task workflow, project membership & access. Supporting: bulk import, comments, attachments, activity feed. Generic: identity/auth, file storage, rate limiting, queue (confirm in D1). Bulk import = **supporting**. *(was P11)* |
| 42 | Default priority | No priority given (form or empty CSV cell) → **Medium**; CSV priority is case-insensitive (O1). |
| 43 | Past due date | Allowed: a task can be overdue (O2). |
| 44 | Title spaces | Titles are trimmed; a title of only spaces is invalid (O3). |
| 45 | CSV header | Exactly `title,description,priority` in that order; blank lines ignored and not counted (O4). |
| 46 | Display name | A User gives a **display name** at registration; the members list shows name + email (O5). |
| 47 | Refresh reuse | Reusing a refresh ends **all** the User's sessions at once — documented exception to one-aggregate-per-change (O6). |
| 48 | Same-status move | Moving a task to the status it already has is rejected as "transition not allowed" (O7). |
| 49 | Project aggregate | Members live **inside** the Project aggregate; no separate `owner_id`; owner = member with role OWNER, also guarded by a partial unique index *(was P1)*. |
| 50 | Outbox events | *Member Removed* and *Import Requested* go through the outbox for reliable follow-up in the worker; **no event crosses a context boundary today**. A future cross-context event gets its own public name *(was P4, reworded in D1)*. |
| 51 | Context map | Identity = open-host service (`UserDirectory`: find by email, display names) → Project Management via anticorruption layer; Imports conformist to Project Management *(was P12)*. |
| 52 | Login throttle | Failed logins counted **per normalised email** in a PostgreSQL table `login_throttle` (no FK to users), so unknown emails are throttled too and the lock reveals nothing; works when Redis is down. Temporary lock *(was P2)*. |
| 53 | Task search | "Contains" search (ILIKE) on **title and description**, trigram GIN indexes (`pg_trgm`). |
| 54 | Comment length | 1–2000 characters, blank rejected. |
| 55 | Project name | 1–100 characters, trimmed (E1). |
| 56 | Project description | Up to 5000 characters, like a task description (E2). |
| 57 | Display name | 1–100 characters, trimmed (E3). |
| 58 | Attachment file name | Up to 255 characters; shown as given, never used as the name on disk (E4). |
| 59 | Register logs in | `POST /auth/register` returns 201 **and** starts a session (cookies set). |
| 60 | Import report | Failed rows are returned **paged inside** `GET /imports/:importId` (`page`, `limit ≤ 100`); no extra endpoint. |
| 61 | 403 vs 409 | 403 = the caller's role can't; 409 = nobody can right now (archived, bad transition, stale version, Owner). Removing or changing the Owner → **409 `OWNER_PROTECTED` for everyone**. |
| 62 | Password length | 15–128 characters, any characters, no composition rules (no second factor). Re-checked against the OWASP Authentication cheat sheet in B3 (A1). |
| 63 | Register and existing emails | Register answers `EMAIL_TAKEN`, so it reveals that an email exists — unavoidable without an e-mail confirmation step. Login reveals nothing; register is rate-limited per IP (#5). Corrects #33 (A2). |
| 64 | Member changes and version | Member endpoints take no `version` from the client; the server checks the version it loaded; a rare clash → `VERSION_CONFLICT`, try again (A3). |
| 65 | Session cookies | `access_token` (~15 min), `refresh_token` (~7 days, Path `/api/v1/auth`), `csrf_token` (readable); final names and lifetimes in B4, configurable by env (A4). |
| 66 | Lost queue jobs | Redis **AOF on, fsync every second**. Outbox rows also record `processed_at` (set by the consumer when the job's work is finished); the relay **re-sends** rows handed over but not finished after a few minutes. Job id = outbox id, jobs idempotent → duplicates do nothing. ADR 0005. |
| 67 | Login transaction | A successful login creates the Session and resets the email's login attempts in **one** transaction (new Session has no other writer; the counter isn't an aggregate). ADR 0003. |
| 68 | Outbox relay location | Relay runs in the **worker** (`FOR UPDATE SKIP LOCKED` polling) and delivers `MemberRemoved` and import jobs; the API never talks to Redis *(was P3)*. |
| 69 | CSRF | Signed double-submit token (HMAC bound to the session) + exact `Origin` check + `Sec-Fetch-Site` check on unsafe methods *(was P5)*. |
| 70 | Password hashing | Argon2id with OWASP minimum settings (19 MiB, t=2, p=1) *(was P6)*. |
| 71 | Nest HTTP adapter | **Express** (`@nestjs/platform-express`, Nest 12 default; `trust proxy` for #5). Nest recommends `platform-node` from 12.3 (default in 13) — revisit on upgrade *(was P13, I1)*. |
| 72 | TypeScript version | **TypeScript 6.0.x**, not 7: typescript-eslint and eslint-config-next accept only `<6.1` *(was P14, I1)*. |
| 73 | Node.js version | **Node 24 LTS** (`.nvmrc`, `engines >=24`), the author's local version; Node 26 is newer LTS, every tool used supports 24 (I1). |
| 74 | Public port | Nginx is published on **8080** by default (`HTTP_PORT` in `.env`), the author's choice; nothing else is published in the production-like stack (I3). |
| 75 | CI scope | **Deliberate deviation from the assignment (§9, line 230).** CI runs only `pnpm install --frozen-lockfile` + `pnpm lint`; typecheck, unit/integration/e2e tests and image builds are **not** in CI (run locally). The author's choice (I5). |
| 76 | Contracts check | `pnpm contracts:check` runs **locally only**; CI stays install + lint (#75). Overrides "CI fails if stale" in #13 / ADR 0007 (B1). |
| 77 | Contracts generator | **openapi-typescript** (types only), despite maintenance mode and its TS ^5 peer (we use 6.0, #72) (B1). |
| 78 | API docs exposure | Swagger UI `/api/v1/docs` and `/api/v1/openapi.json` are served **only outside production** (B1). |
| 79 | Workspace packages | **Build first**: `lint`/`typecheck`/`test` build backend-core before running; api dev container runs backend-core `tsc --watch` next to Nest; Vitest reads backend-core sources (closes the I1 follow-up, B1). |
| 80 | Activity log FKs | B2 creates `activity_logs` **without** its two FKs (their tables don't exist yet); B3 adds `actor_id → users`, B6 adds `project_id → projects`. End state = ERD (B2). |
| 81 | Migration round trip | "Up → down (all) → up on a fresh DB" runs as an **integration test** (`pnpm test:int`), not in CI (#75) (B2). |
| 82 | backend-core test location | Tests live in `packages/backend-core/tests/`, mirroring `src/`; shared test helpers in `test-setup/` (not built). Apps keep `*.spec.ts` next to the code. (Author, B2 review.) |
| 83 | Temporary lock numbers | 5 failed logins in a row for one email → locked for 1 minute; a successful login clears the count. Constants in code (`LoginLock`), not env. No time window: the count only resets on success or when it locks. |
| 84 | Repository style | Repositories write plain SQL through the unit of work's `EntityManager` and map rows to domain objects by hand; no TypeORM entity classes. TypeORM = connection, transactions, migrations. |
| 85 | Bad-password check | Not done: the only password rule is length 15–128 (#62). OWASP also suggests blocking common/breached passwords; skipped as out of scope for this task. |
| 86 | Session cookies (final, B4) | `access_token` (JWT HS256 with `sub` + `sid`, 15 min), `refresh_token` (7 days, Path `/api/v1/auth`), `csrf_token` (readable, as long as the refresh). All SameSite=Lax (api.md §4; the plan's "Strict" for refresh was older), Secure in production. Lifetimes: `ACCESS_TOKEN_TTL_SECONDS`, `REFRESH_TOKEN_TTL_SECONDS`. Completes #65. |
| 87 | Origin check | Every POST/PATCH/PUT/DELETE must carry `Origin` exactly equal to `APP_ORIGIN`; a missing `Origin` is rejected too (403 `CSRF_INVALID`), and `Sec-Fetch-Site: cross-site` is rejected. One global guard does Origin → @Public → access token → CSRF token. |
| 88 | Logout | `POST /auth/logout` is public (no access token needed, Origin still checked): it ends the Session of the refresh cookie if any and always clears cookies. An access token stays valid until it expires (≤ 15 min). |
| 89 | UI quality | The frontend must be eye-appealing and polished, not shadcn defaults: shadcn/ui components everywhere, brand theme (indigo primary, Geist font), page headers, icons, badges, skeletons, empty states, toasts; each screen checked in the browser at 360/768/1280 px. Required by the author (F1). |
| 90 | Frontend imports | Chosen by the author in F1 (assignment §6 and AC14 edited to match): no `index.ts` files anywhere in `apps/web`, files are imported directly; Steiger, its fixtures and the ESLint public-API rule are removed. FSD layers/slices stay as folders; their rules are kept by review only. AC14 is shown with the backend fixtures. Server-only files use `import 'server-only'`. |
| 91 | No shared/ folder | Chosen by the author in F1: the FSD shared layer's segments sit directly in `apps/web/src` (`api/`, `config/`, `ui/`, `lib/`); imports are `@/ui/button`, `@/config/routes`. Assignment §6 tree edited to match. |
| 92 | SSR & expired access token (P10, final) | The server never refreshes. The server API client forwards only `access_token`; on 401 a Server Component renders without prefetched data and the browser client refreshes once and loads it. Chosen in F2. |
| 93 | Web API client | `openapi-fetch` typed by `@app/contracts` `paths`. Browser: our own `fetch` passed to `createClient` adds `X-CSRF-Token` on unsafe methods and does a single-flight `/auth/refresh` on 401 + one retry; refresh failure → `queryClient.clear()` + `/login`. Server: `server-only` module, base URL `API_INTERNAL_URL` = backend origin (`http://backend:3000`), `redirect: 'error'`. `@app/contracts` exports its TS source for types (no build step for the web). Chosen in F2. |
| 94 | Logged-out redirect (`proxy.ts`) | Checks the `csrf_token` cookie, which lives as long as the session, not `access_token` (gone after 15 min while the refresh token still works, #92). Optimistic only; the API still checks every request. Protected pages get `Cache-Control: no-store` so the back button after logout reloads and redirects. |
| 95 | `helpers` segment | Chosen by the author in F4: the FSD `lib` segment is named `helpers` everywhere in `apps/web` (`src/helpers`, `<slice>/helpers`); "lib" reads as "third-party library". shadcn's `components.json` aliases point there too. |
| 96 | Scope cut (after F6) | Chosen by the author: **cut** B11 comments, W6 maintenance jobs (orphan cleanup only described in ADR 0005), F11 a11y/responsive pass (screens are still checked as built, #89). **Shrunk**: B12 (AC09 rules kept, no extra VOs, simple compensation), F8 attachments only, B13/F9 simple activity feed. CSV import (B14, W4, W5, F10) goes first and is not shrunk. Comment endpoints are listed as unfinished in the README. Status `[-]` = cut. |

## Facts from current docs that change the assignment's wording

| # | Topic | Note |
|---|---|---|
| F1 | Next.js middleware | Next.js 16 renamed `middleware.ts` → **`proxy.ts`**. Used only for an optimistic redirect; backend is the authority. |
| F2 | Nginx rate variables | Open-source Nginx can't use variables in `rate=` → values are injected at container start via the image's template/envsubst mechanism. |
| F3 | Clean vs Hexagonal | Per the book (ch. 8) they are the **same pattern** (ports & adapters) with different names; DDD is the methodology, not a third architecture. |

## Proposed by Claude — confirm during review (move to the first table when accepted)

| # | Topic | Proposal |
|---|---|---|
| P8 | Login UI placement | Login/register form lives in the `_pages/login` slice (FSD auth guide), not `features/auth-by-password`, unless it becomes reused. |
| P10 | SSR & expired access token | Final in #92. |
