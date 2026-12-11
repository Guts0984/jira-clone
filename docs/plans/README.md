# Plans

Plans are grouped **by part**; work is executed **feature by feature** in the order below (decision #3).
Claude Code takes the first `[ ]` item, finishes it, writes `docs/review-notes/<ID>.md`, marks it `[~]`, and **stops**
for review (decision #1). After you commit, say `next`.

Status: `[ ]` todo · `[~]` awaiting review · `[x]` approved · `[!]` blocked · `[-]` cut (#96)

| File | Part |
|---|---|
| `00-design.md` | D — event storming, subdomains, language, contexts, ERD, API draft, ADRs |
| `01-infra.md` | I — monorepo, Dockerfiles, Compose, **Nginx + per-IP auth rate limit**, CI, architecture lint |
| `02-backend.md` | B — NestJS (DDD + Clean + Hexagonal) |
| `03-worker.md` | W — worker: outbox relay, policies, CSV import process manager |
| `04-frontend.md` | F — Next.js + FSD |
| `05-quality.md` | Q — acceptance matrix, security pass, Docker labs, docs, defense prep |

## Execution order

Mentor checkpoints (assignment §11) are marked ◆ — a good moment to show the mentor a demo/PR.
DDD reference for every backend/design step: *Learning Domain-Driven Design* (notes in
`.claude/skills/backend-hexagonal-ddd/references/learning-ddd-khononov.md`).

**Stage 1 — Architecture (≈2 days)**
1. [x] D0 Event storming (written)
2. [x] D1 Subdomains, ubiquitous language, bounded contexts, context map
3. [x] D2 C4, architecture per module, dependency graph, FSD map
4. [x] D3 ERD draft
5. [x] D4 API draft & error policy
6. [x] D5 ADRs ◆ architecture review with mentor before any app code

**Stage 2 — Platform (≈2 days)**
7. [x] I1 Monorepo skeleton
8. [x] I2 Dockerfiles
9. [x] I3 Compose (prod-like + dev)
10. [x] I4 Nginx edge + per-IP auth rate limit
11. [x] I5 CI skeleton
12. [x] I6 Architecture lint (dependency-cruiser; Steiger removed in F1, #90)
13. [x] B1 API bootstrap (config, logs, errors, OpenAPI, health)
14. [x] B2 Persistence foundation (migrations, UoW, domain events → activity/outbox, Testcontainers, seed runner) ◆

**Stages 3–4 — Feature slices (≈7 days)**

*Slice: Auth*
15. [x] B3 Identity domain + persistence
16. [x] B4 Auth use cases + HTTP (cookies, rotation, CSRF, account throttle)
17. [x] F1 FSD skeleton, providers, shared UI
18. [x] F2 API client, single-flight refresh, server client
19. [x] F3 Auth screens & session

*Slice: Projects & members*
20. [x] B5 Project aggregate (with members) & permissions
21. [x] B6 Projects & membership: persistence, use cases, HTTP
22. [x] F4 Projects list, create/edit/archive, project shell
23. [x] F7 Members management

*Slice: Tasks*
24. [x] B7 Task aggregate
25. [x] B8 Tasks persistence + use cases (ChangeTaskStatus)
26. [x] W1 Worker bootstrap & lifecycle
27. [x] W2 Outbox relay (generic)
28. [x] W3 Policy: unassign tasks of a removed member
29. [x] B9 Tasks query side + HTTP
30. [x] B10 Seed 10k + EXPLAIN ANALYZE
31. [x] F5 Task list/board, SSR hydration, URL filters
32. [x] F6 Task forms, optimistic status change, drag-and-drop ◆

**Stage 5 — Import, attachments, activity (scope cut by the author, #96)**

*Slice: CSV import (first)*
33. [x] B12 Attachments + storage port (shrunk: the storage port is needed by the import)
34. [ ] B14 Request import + outbox + progress endpoint
35. [ ] W4 CSV import process manager
36. [ ] W5 Crash/retry proof
37. [ ] F10 CSV import UI ◆

*Slice: Attachments & activity*
38. [ ] F8 Attachments UI (shrunk: no comments)
39. [ ] B13 Activity feed (simple)
40. [ ] F9 Activity view (simple)

*Cut (#96)*
- [-] B11 Comments
- [-] W6 Maintenance jobs — orphan cleanup only described in ADR 0005 (B12)
- [-] F11 Accessibility & responsive pass — each screen is still checked when it is built

**Stage 6 — Hardening & defense (≈3 days)**
41. [ ] Q1 Acceptance matrix & gap tests
42. [ ] Q2 Security review pass
43. [ ] Q3 Docker failure labs (runbook, incl. Nginx rate-limit lab)
44. [ ] Q4 Documentation completion
45. [ ] Q5 Defense preparation ◆

Cut with the author (#96): comments (B11), maintenance jobs (W6), the separate a11y/responsive pass (F11). Never cut:
DDD/FSD, permissions, transactions, Docker, worker recovery (assignment §11).

## Acceptance criteria → where they are proven

| AC | Subpart(s) |
|---|---|
| AC01 auth + rotation | B4, F3 |
| AC02 viewer / outsider | B6, B9 |
| AC03 invalid transition | B8, B9 |
| AC04 concurrent version | B8, B9 |
| AC05 audit failure rollback | B2, B8 |
| AC06 foreign assignee | B8, B9 |
| AC07 filters after reload, SSR cache isolation | F5 |
| AC08 optimistic rollback + 409 | F6 |
| AC09 file validation + foreign download | B12, F8 |
| AC10 10k CSV with 100 invalid | W4 |
| AC11 worker restart / enqueue recovery | W2, W5, Q3 lab 5–6 |
| AC12 container recreation + backup | Q3 labs 1–3 |
| AC13 fresh clone + CI | I5 (lint only, #75), Q4 |
| AC14 architecture lint | I6 |
| AC15 archived project + nested resources | B6, B9, B12 |
