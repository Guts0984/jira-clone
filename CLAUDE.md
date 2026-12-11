# CLAUDE.md — Project Management Platform (mini-Jira)

Trainee/Junior fullstack challenge: Next.js + NestJS + TypeScript monorepo.
The full assignment is in `docs/assignment.md` (Ukrainian). The author must be able to
explain and change every line **without AI** at the defense, so you implement **and explain**.

## 1. How we work (non-negotiable)

1. **One subpart at a time.** The order is in `docs/plans/README.md` ("Execution order").
   Take the first subpart whose status is `[ ]`. Never start a second subpart in the same run.
2. **Before starting**, run `git status`. If the tree is not clean, the previous subpart has not
   been reviewed/committed yet: **stop and ask**. Do not start new work on top of unreviewed changes.
   When the tree is clean and the previous subpart is `[~]`, mark it `[x]` (approved) first.
3. **Never** `git commit`, `git push`, create branches, or open PRs. Leave all changes uncommitted.
   The user reviews the diff and commits.
4. **Read the sources first.** Every subpart has a "Read first" list. Re-fetch those pages live
   (WebFetch) before writing code, and also read the matching skill's `references/` notes.
   Do not rely on memory for framework APIs: check the docs for the **installed** version.
   If a doc contradicts the plan or the assignment, **stop and ask**; then record the answer in
   `docs/decisions.md`.
5. **Ask, don't assume.** Anything ambiguous that changes behaviour, data, security or the public
   API → ask the user with concrete options before implementing. Small internal naming choices you
   may make yourself, but list them in the review note.
6. **Finish = verify + explain + stop.** Follow the `subpart-workflow` skill:
   run the subpart's "Done when" checks, write `docs/review-notes/<ID>.md`, append to
   `docs/ai-usage.md`, set the subpart to `[~]` (awaiting review), print a short summary
   and **STOP**. Wait for the user ("approved", "next", or change requests).
7. Change requests from review are handled inside the same subpart (it stays `[~]`).

Status legend in plans: `[ ]` todo · `[~]` done, awaiting review · `[x]` approved · `[!]` blocked (reason written next to it) · `[-]` cut (reason in `docs/decisions.md` #96).

## 2. Skills to load

| When | Skill |
|---|---|
| Starting/finishing any subpart | `subpart-workflow` |
| Anything in `apps/api`, `apps/worker`, `packages/backend-core`, and design docs (D0–D5) | `backend-hexagonal-ddd` |
| Anything in `apps/web` | `frontend-fsd-nextjs` |
| Docker, Compose, Nginx, CI, Redis/BullMQ ops, runbook labs | `infra-docker-nginx` |

## 3. Architecture in one screen

**DDD reference = the book** *Learning Domain-Driven Design* (Vlad Khononov). Distilled notes:
`.claude/skills/backend-hexagonal-ddd/references/learning-ddd-khononov.md`. The author's own copy may be at
`docs/books/learning-ddd.pdf` (git-ignored — never commit it); when it exists, re-read the chapter a subpart names.
The Fowler pages in the assignment are only overviews.

**Strategy before tactics.** Ubiquitous language (`docs/ubiquitous-language.md`) → subdomains (core: task workflow,
project membership & access; supporting: import, comments, attachments, activity; generic: identity, storage, rate
limiting, queue) → bounded contexts **Identity**, **Project Management**, **Imports** (decision #18) → context map
(Identity open-host service → PM anticorruption layer; Imports conformist to PM).

**Backend** = modular monolith; domain model + **ports & adapters** (= hexagonal = clean = onion: the book treats them as
one pattern; DDD is the methodology, not a third architecture). Same structure in every module (decision #16).

```
<context>/<module>/domain          plain TS only: aggregates, entities, value objects, domain events/errors/services
<context>/<module>/application     use cases, ports/in, ports/out, policies, authorization, transaction boundaries
<context>/<module>/infrastructure  repositories (plain SQL via TypeORM EntityManager + row mappers, #84), fs storage, BullMQ, clock …
<context>/<module>/presentation    HTTP controllers, DTOs, mappers (inbound adapters); queue consumers live in worker
<context>.module.ts                composition root: binds port tokens → adapters
```
- `domain` imports nothing from NestJS, TypeORM, Redis, HTTP, or `application`/`infrastructure`.
- `application` never imports `infrastructure` or `presentation`.
- Controllers only translate transport → command → use case → response DTO. No business logic.
- Ports are bound with Symbol tokens (TS interfaces don't exist at runtime).
- Domain errors are not HTTP exceptions; one filter maps them to 400/403/404/409.
- **Aggregates**: Project (with its members), Task, Comment, Attachment, Import (process manager), User, Session.
  **One aggregate per transaction**; the only exception is an import batch creating new tasks (decision #19).
  Optimistic concurrency (`version`) on every aggregate.
- **Domain events** recorded by aggregates → written to `activity_logs` (and public ones to the outbox) in the same
  transaction by the persistence layer (decision #17). Cross-aggregate effects run as **policies** in the worker via the
  outbox (e.g. member removed → unassign tasks, decision #8) — eventually consistent, idempotent.
- Reads for lists/feeds use query ports straight to tables (no aggregate loading).

**Frontend** = Feature-Sliced Design per the official docs (see `docs/decisions.md` #12):
```
apps/web/app/          Next.js App Router routing only (thin re-exports)
apps/web/proxy.ts      Next.js 16+ proxy (formerly middleware), only if needed
apps/web/src/_app/     FSD app layer (providers, styles, api-routes)
apps/web/src/_pages/   FSD pages layer
apps/web/src/widgets | features | entities
apps/web/src/api | config | ui | helpers   the FSD "shared" layer, without a shared/ folder (#91); `helpers` instead of FSD's `lib` (#95)
```
Imports go only to layers strictly below; no cross-imports between slices of one layer
(entities may use `@x` sparingly). **No `index.ts` files in `apps/web`**: import the file directly
(`@/ui/button`, `@/_pages/login/ui/login-page`); server-only files `import 'server-only'`. No Steiger (decision #90).

**UI quality is a requirement, not polish.** The frontend is the most visible part: every screen must look designed and eye-appealing, built from shadcn/ui components (Card, Button, Input, Dialog, Badge, DropdownMenu, Skeleton, Sonner…) with the project's brand theme, clear hierarchy, spacing and icons (lucide). No bare unstyled HTML, no raw default look. (decision #89)

**Edge** = Nginx is the only public entrypoint: `/api/` → backend, everything else → Next.js;
per-IP rate limiting on auth endpoints (see `infra-docker-nginx`).

## 4. Hard rules from the assignment

- No `synchronize: true` (anywhere except throwaway tests); migrations up/down, run by the one-shot `migrate` service.
- No secrets in Git; `.env.example` only with placeholders. Env validated at startup.
- No `any` without a `// reason:` comment. TypeScript `strict` everywhere.
- No business logic in controllers; UI never touches the DB.
- No `forwardRef` to resolve cycles; fix the dependency direction instead.
- Never log passwords, tokens, cookies, or `Authorization` headers.
- Tests that need PostgreSQL/Redis run against real PostgreSQL/Redis (Testcontainers), never SQLite.
- Dependencies: current stable versions, pinned by `pnpm-lock.yaml`; install with `--frozen-lockfile` in CI.
- Unfinished requirements are marked as unfinished, never hidden behind mocks.

## 5. Decisions already made

See `docs/decisions.md` (short, human-readable). Do not re-open them; if new information
contradicts one, ask the user.

## 6. Commands

Node 24 (`.nvmrc`), pnpm pinned by `packageManager`. Root scripts run the same script in every package
(`pnpm -r --if-present <script>`); one package: `pnpm --filter @app/<api|worker|web|backend-core|contracts> <script>`.

```
pnpm install               # CI: pnpm install --frozen-lockfile
pnpm lint                  # eslint + prettier --check + lint:arch
pnpm lint:arch             # dependency-cruiser (backend layers/contexts)
pnpm format                # prettier --write
pnpm typecheck             # builds backend-core, then tsc --noEmit per package (web: next typegen first)
pnpm test                  # unit (Vitest; backend-core: tests/ mirrors src/, helpers in test-setup; apps: *.spec.ts next to the code) + test:arch
pnpm test:arch             # architecture fixtures must fail with their rule (AC14), tools/arch-fixtures/check.sh
pnpm test:int              # integration (Testcontainers): backend-core repos/UoW + api auth flow (AC01)
pnpm test:e2e              # web: Playwright against a running stack (E2E_BASE_URL, default http://localhost:8080); API e2e later
pnpm build                 # tsc builds for api/worker/packages, next build for web
pnpm contracts:generate    # api OpenAPI → packages/contracts (openapi.json + src/generated/api.ts)
pnpm contracts:check       # local only: fails if packages/contracts is stale (not in CI, #75)
pnpm --filter @app/api start   # node dist/main.js, GET /api/v1/health/live, /api/v1/health/ready
docker build -f infra/docker/<api|worker|web>.Dockerfile -t jira-<name> .   # context = repo root
cp .env.example .env && docker compose up --build             # prod-like, http://localhost:8080
pnpm dev                   # = docker compose -f compose.yaml -f compose.dev.yaml up --build (hot reload)
docker compose down        # keeps volumes; `down -v` deletes data
scripts/check-rate-limit.sh  # Nginx auth rate limit against a running stack (needs curl, jq)
docker run --rm -v "$PWD:/repo" --workdir /repo rhysd/actionlint:1.7.12   # validate .github/workflows
# CI (.github/workflows/ci.yml) runs only install --frozen-lockfile + lint (decision #75)
```

## 7. Language

All docs, plans, notes and code comments in English. Identifiers in English.
