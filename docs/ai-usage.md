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
