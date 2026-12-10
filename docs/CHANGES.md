# Kit changes

## v2 — aligned with *Learning Domain-Driven Design* (Khononov) — 2026-12-09

Why: the assignment's DDD link is a short overview; the author's book goes much deeper. v1 matched the book on
mechanics (value objects, aggregate root, version check in UPDATE, ports & adapters, outbox) but missed the strategy part
and broke a few of its rules.

| # | What changed | Book |
|---|---|---|
| 1 | New book notes: `.claude/skills/backend-hexagonal-ddd/references/learning-ddd-khononov.md` (primary DDD reference; Fowler pages kept as overview) | all |
| 2 | New design step **D0 Event storming** (Claude drafts, you correct) | ch. 12 |
| 3 | D1 now starts with **subdomains** (core / supporting / generic) and a **ubiquitous language** doc with Given/When/Then behaviour scenarios; no technical words in the glossary | ch. 1–2 |
| 4 | Context map uses the book's pattern names (open-host service, anticorruption layer, conformist); public vs private events | ch. 4, 9, 15 |
| 5 | **Members moved inside the Project aggregate** (one-owner rule needs strong consistency) — proposal P1 | ch. 6 |
| 6 | **One aggregate per transaction** enforced; the import batch is the only documented exception (your decision #19) | ch. 6 |
| 7 | **Removing a member → tasks unassigned eventually** via outbox + worker policy (your decision #8, revised) — new subpart W3 | ch. 9 |
| 8 | **Activity log = domain events written in the same transaction** by the persistence layer; no manual "record" calls (your decision #17) | ch. 7 |
| 9 | CSV import modelled as a **process manager** (`Import` aggregate drives the process) | ch. 9 |
| 10 | Worker bootstrap + generic outbox relay moved earlier (Tasks slice) because the member-removal policy needs them | ch. 9 |
| 11 | "Clean vs Hexagonal" explained as one pattern (ports & adapters) with different names | ch. 8 |
| 12 | Domain model + ports & adapters kept in **every** module because the assignment requires it (your decision #16); ADR 0008 lists where the book would use simpler transaction scripts | ch. 5, 10 |
| 13 | Testing strategy named: testing pyramid for the domain model; test names = UL scenarios | ch. 10 |
| 14 | New ADRs 0008–0010; plans now cite book chapters in "Read first" | — |
| 15 | Bounded contexts stay as the assignment says (Identity, Project Management, Imports — decision #18); the book's "start wide" option is noted for the D-stage review | ch. 3, 10 |

Subparts: 46 → 48 (added D0 and W3; old W3–W5 became W4–W6).
