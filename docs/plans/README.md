# Plans

Plans are grouped **by part**; work is executed **feature by feature** in the order below (decision #3).
Claude Code takes the first `[ ]` item, finishes it, writes `docs/review-notes/<ID>.md`, marks it `[~]`, and **stops**
for review (decision #1). After you commit, say `next`.

Status: `[ ]` todo · `[~]` awaiting review · `[x]` approved · `[!]` blocked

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
22. [ ] F4 Projects list, create/edit/archive, project shell
23. [ ] F7 Members management

*Slice: Tasks*
24. [ ] B7 Task aggregate
25. [ ] B8 Tasks persistence + use cases (ChangeTaskStatus)
26. [ ] W1 Worker bootstrap & lifecycle
27. [ ] W2 Outbox relay (generic)
28. [ ] W3 Policy: unassign tasks of a removed member
29. [ ] B9 Tasks query side + HTTP
30. [ ] B10 Seed 10k + EXPLAIN ANALYZE
31. [ ] F5 Task list/board, SSR hydration, URL filters
32. [ ] F6 Task forms, optimistic status change, drag-and-drop ◆

**Stage 5 — Collaboration & import (≈4 days)**

*Slice: Activity*
33. [ ] B13 Activity feed (query side)
34. [ ] F9 Activity view

*Slice: Comments & attachments*
35. [ ] B11 Comments
36. [ ] B12 Attachments + storage port
37. [ ] F8 Comments & attachments UI

*Slice: CSV import*
38. [ ] B14 Request import + outbox + progress endpoint
39. [ ] W4 CSV import process manager
40. [ ] W5 Crash/retry proof
41. [ ] W6 Maintenance jobs (orphans)
42. [ ] F10 CSV import UI ◆

**Stage 6 — Hardening & defense (≈3 days)**
43. [ ] F11 Accessibility & responsive pass
44. [ ] Q1 Acceptance matrix & gap tests
45. [ ] Q2 Security review pass
46. [ ] Q3 Docker failure labs (runbook, incl. Nginx rate-limit lab)
47. [ ] Q4 Documentation completion
48. [ ] Q5 Defense preparation ◆

If time runs short, agree with the mentor to trim comments/UI polish (B11, F8, F11) — never DDD/FSD, permissions,
transactions, Docker, or worker recovery (assignment §11).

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
| AC15 archived project + nested resources | B6, B9, B11, B12 |
