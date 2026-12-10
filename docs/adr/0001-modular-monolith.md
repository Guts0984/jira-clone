# ADR 0001 — Modular monolith; bounded contexts as module boundaries

**Status:** accepted · 2026-12-10 · decisions #18, #37

## Context
One trainee, one team, ~3 weeks. The assignment asks for DDD with bounded contexts (Identity, Project Management,
Imports), a backend that scales to several replicas, a separate worker, and a monorepo whose layout may differ from the
sample if the alternative is written here (§3). The book: a bounded context is the widest *valid* monolith; not every
context should be a service (ch. 3, 14).

## Options
1. **Microservices** per context: independent deploys, but network calls, distributed transactions and three databases
   for one team. The book warns that aggregate- or context-sized services are often too shallow (ch. 14).
2. **Plain monolith** (folders by technical layer): fastest start, but contexts leak into each other and nothing stops it.
3. **Modular monolith**: one deployable API + one worker, contexts as modules in one codebase, boundaries checked by lint.

## Decision
Option 3.
- **Repo:** pnpm monorepo. `apps/api` (HTTP), `apps/worker` (queue consumers, outbox relay), `apps/web` (Next.js),
  `packages/backend-core` (domain + application + infrastructure, used by api **and** worker), `packages/contracts`
  (generated API types, ADR 0007). Different from the assignment's sample: business code lives in `backend-core`
  so the worker uses the same use cases without importing `apps/api`.
- **Contexts** = top-level folders in `backend-core`: `identity`, `project-management`, `imports` (+ technical `platform`).
  They talk only through public application APIs (`UserDirectory`, PM use cases); see `architecture.md` §2–3, §10.
- **Activity** is a module of Project Management (a read model over its events, #17), not a context.
- **Scaling:** several stateless API replicas behind Nginx, shared PostgreSQL and uploads volume. Split along context
  lines only if a real need appears (ch. 14).

## Consequences
- + One transaction can cover what one use case needs; no distributed transactions.
- + Moving Imports into Project Management later (the book's "start wide", ch. 10) is just a folder move (#37).
- − Boundaries only hold if lint enforces them → dependency-cruiser in CI (I6, AC14).
- − All contexts share one database. Each context owns its tables and nobody else writes them; this is a rule we keep
  by convention, not one the database enforces.
