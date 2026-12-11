# Part Q — Documentation (stage 6)

Tests are written inside their feature subparts. This part finishes the documentation.

---

### Q4 — Documentation completion `[ ]`
**Depends on:** F10
**Scope:**
- [ ] `docs/architecture.md` final: subdomains, C4, contexts + context map, dependency graph, sequence diagrams (login,
  task transition, member removed → policy, import/retry, SSR data flow) matching the real code.
- [ ] `docs/ubiquitous-language.md` and `docs/event-storming.md` updated to match the code (book ch. 2: the language
  evolves with the model; rename code if a term changed).
- [ ] `docs/erd.md` final (from migrations), `docs/adr/*` updated, `docs/decisions.md` cleaned (P-items accepted or rejected).
- [ ] `docs/ai-usage.md` summary on top of per-subpart entries.
- [ ] README: clean clone → env → `docker compose up --build` → migrations → seed → tests → backup/restore → troubleshooting;
  known limitations; next improvements.
- [ ] Fresh-clone rehearsal in a temp directory (AC13).
**Done when:** AC13 demonstrated; CI green.

