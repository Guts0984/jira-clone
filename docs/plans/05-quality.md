# Part Q — Testing, failure labs, docs, defense (stage 6)

Most tests are written inside their feature subparts. This part closes gaps, proves the acceptance criteria end to end,
runs the Docker labs, and finishes the documentation.

---

### Q1 — Acceptance criteria matrix & gap tests `[ ]`
**Depends on:** all B, W, F subparts
**Scope:**
- [ ] `docs/acceptance.md`: AC01–AC15 → test file(s) / lab → how to run → current status.
- [ ] Write any missing tests; ensure integration tests use real PostgreSQL/Redis and are order-independent
  (run with shuffle).
- [ ] CI stays lint-only (#75); integration and e2e run locally.
**Done when:** every AC row is green or explicitly marked unfinished with a reason.

### Q2 — Security review pass `[ ]`
**Depends on:** Q1
**Read first:** OWASP cheat sheets (Authentication, Session Management, CSRF, File Upload, Logging, REST Security).
**Scope:** checklist in `docs/security.md`: cookies flags, CSRF, rate limits (Nginx + account), password hashing, log
redaction (grep test logs for tokens), file upload, 403/404 consistency, error envelope without stacks, headers, DB/Redis
not published, secrets only in env. Known limitations & trade-offs section.
**Done when:** checklist complete with evidence links.

### Q3 — Docker failure labs (runbook) `[ ]`
**Depends on:** Q1
**Skill:** `infra-docker-nginx`. Disposable local environment only.
**Scope:** `docs/runbook.md`, for each lab: goal · commands · expected · **actual output** · explanation.
- [ ] 1 Persistence after recreating backend/postgres containers (task + file survive).
- [ ] 2 `down` vs `down -v` (after backup).
- [ ] 3 `pg_dump` + `pg_restore` into a new DB, row counts compared; separate uploads backup; why DB backup has no files.
- [ ] 4 Wrong DB host `localhost` inside the container: diagnose with DNS (`getent hosts postgres`), ports, logs.
- [ ] 5 Redis stopped: CRUD works, import POST still 202 (outbox), Redis back → relay enqueues → import completes.
- [ ] 6 Kill worker mid-import, restart, no duplicates, correct counters (W4 script).
- [ ] 7 Single-stage vs multi-stage image sizes; layers and build cache explained.
- [ ] 8 Two backend replicas (`--scale backend=2`), Nginx balances, auth works on both, shared uploads; limits of local
  volumes across hosts.
- [ ] 9 Nginx per-IP auth rate limit: burst then 429 JSON; other routes unaffected; spoofed X-Forwarded-For ignored.
- [ ] Backup/restore and troubleshooting sections.
**Done when:** every lab has real pasted output.

### Q4 — Documentation completion `[ ]`
**Depends on:** Q1–Q3
**Scope:**
- [ ] `docs/architecture.md` final: subdomains, C4, contexts + context map, dependency graph, sequence diagrams (login,
  task transition, member removed → policy, import/retry, SSR data flow) matching the real code.
- [ ] `docs/ubiquitous-language.md` and `docs/event-storming.md` updated to match the code (book ch. 2: the language
  evolves with the model; rename code if a term changed).
- [ ] `docs/erd.md` final (from migrations), `docs/adr/*` updated, `docs/decisions.md` cleaned (P-items accepted or rejected).
- [ ] `docs/ai-usage.md` summary on top of per-subpart entries.
- [ ] README: clean clone → env → `docker compose up --build` → migrations → seed → tests → backup/restore → troubleshooting;
  known limitations (incl. the cut items of #96: comments, orphan-cleanup job, a11y pass); next improvements.
- [ ] Fresh-clone rehearsal in a temp directory (AC13).
**Done when:** AC13 demonstrated; CI green.

### Q5 — Defense preparation `[ ]`
**Depends on:** Q4
**Scope:**
- [ ] `docs/defense-notes.md`: each defense question from assignment §13 with a short answer **pointing to the code/ADR**
  (the author rewrites answers in their own words).
- [ ] Rehearsal sheet for live tasks: add a status transition (files + test), find a planted FSD/domain boundary violation,
  diagnose DB connection, reproduce and fix a 409, restore worker after failure — each with the exact commands.
- [ ] "Which abstractions could be removed" list (start from ADR 0008: modules the book would implement as transaction
  scripts).
- [ ] Walk through the self-check questions at the end of `learning-ddd-khononov.md` and answer them from our code.
**Done when:** the author can walk the ChangeTaskStatus flow end-to-end without notes (self-check, not automated).
