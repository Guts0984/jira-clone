# Part D — Design docs (mentor stage 1)

**Goal:** agree on words, model, boundaries, database and API **before** writing any code (assignment §11).
Everything in this part is documentation. Order: business first, then the model, then technology.
Main reference: the book notes in `.claude/skills/backend-hexagonal-ddd/references/learning-ddd-khononov.md`.

Each subpart below has the same parts:
- **Produces**: the file(s) it writes
- **Read first**: sources to re-read before writing
- **Steps**: what goes into the file
- **Done when**: how we know it's finished
- **Review focus**: what you should look at hardest

---

### D0 — Event storming (written) `[x]`

**Produces:** `docs/event-storming.md`
**Read first:** book ch. 12 (event storming), ch. 2 (ubiquitous language); assignment §4.

**Steps:**
1. List every business event in past tense (*Task Created, Member Removed …*) and put them in time order: happy path
   first, then alternatives (rejected transition, version conflict, invalid CSV row …).
2. Mark pain points / open questions and the pivotal events (where the story changes phase).
3. For three processes (task lifecycle, membership, CSV import), add who does what (commands + actors), what reacts
   automatically (policies), what people look at (read models), outside systems (probably none), and which aggregate
   handles each command.
4. Group aggregates into bounded-context candidates and compare with decision #18.
5. Write down what we learned: new terms, words with two meanings, questions for the mentor.

**Done when:** every business rule in assignment §4 shows up as an event, command, policy or pain point.
**Review focus:** event names are business words, not database words ("record saved", "row inserted").

---

### D1 — Subdomains, language, bounded contexts, context map `[x]`

**Depends on:** D0
**Produces:** `docs/ubiquitous-language.md` and the first sections of `docs/architecture.md`
**Read first:** book ch. 1–4; Fowler bliki pages (overview only).

**Steps:**
1. **Subdomains** (`architecture.md`): table of subdomains, each marked core / supporting / generic, with the book's
   reasoning and what that means for how we build it (decision #41).
2. **Glossary** (`ubiquitous-language.md`): business words only, one meaning each.
   - List the synonyms we reject (e.g. "ticket / issue → Task", "collaborator / participant → Member").
   - Explain User (Identity) vs Member (Project Management).
   - Write **Given / When / Then scenarios** for every rule: status transitions, the role table, archived projects,
     "assignee must be a member", which import rows are valid. These scenarios become test names later.
3. **Bounded contexts** (`architecture.md`): Identity, Project Management, Imports (decisions #18, #37). For each: purpose,
   subdomains inside, aggregates, what it offers to others.
4. **Context map** (one small Mermaid diagram) with the book's pattern names (decision #51): Identity offers a small
   published `UserDirectory` → Project Management translates it (anticorruption layer); Imports follows Project
   Management's model (conformist). List which events are public (#50).
5. **Aggregates**: Project (with members, #49), Task, Comment, Attachment, Import, User, Session. For each: its rules and
   **why its boundary is where it is** (does this data have to be exactly up to date for the rule? book ch. 6).
6. **Rules that span aggregates** and how each is handled:
   - "assignee must be a member": read the Project when assigning
   - "member removed → unassign tasks": policy via outbox (#8, #21, #22)
   - "import creates many tasks at once": documented exception (#19)

**Done when:** every rule in assignment §4 maps to an aggregate rule, a use-case rule or a policy.
**Review focus:** subdomain types; where Project / Task / member boundaries are; no technical words in the glossary.

---

### D2 — Architecture diagrams and module structure `[x]`

**Depends on:** D1
**Produces:** more sections of `docs/architecture.md`
**Read first:** book ch. 8, 10; Cockburn (hexagonal); Uncle Bob (clean); FSD overview, layers, Next.js guide.

**Steps:**
1. **C4 diagrams**: system context, and containers (browser, nginx, frontend, backend ×N, worker, migrate, postgres, redis,
   uploads volume).
2. **Per backend module**: which business-logic pattern we use (domain model, #16), what the book would pick instead, the
   architecture (ports & adapters) and the testing approach. This feeds ADR 0008.
3. **Backend dependency rules**: which folder may import which (this is what dependency-cruiser will enforce).
4. **Frontend FSD map**: planned slices per layer, named in the glossary's words, one line each, and why it is (or
   isn't) a feature or widget.
5. **Sequence diagrams (drafts)**:
   - login + refresh
   - ChangeTaskStatus (with its events going to activity)
   - member removed → outbox → policy → unassign
   - CSV import with retry
   - server-side rendering data flow

**Done when:** all diagrams render in GitHub's Markdown preview.
**Review focus:** where each transaction starts and ends; which steps are only eventually consistent.

---

### D3 — Database design (ERD) `[x]`

**Depends on:** D1
**Produces:** `docs/erd.md`
**Read first:** PostgreSQL docs on constraints and partial indexes; TypeORM "why migrations"; book ch. 6 (aggregates,
versions), ch. 9 (outbox).

**Steps:**
1. **ERD (Mermaid)** for: users, refresh_sessions, login_throttle (P2), projects, project_members, tasks, comments,
   attachments, activity_logs, imports, import_rows, outbox_messages.
2. **Which tables form which aggregate** (e.g. `projects` + `project_members` = Project, one `version` on `projects`).
3. **Per table**: columns and types (UUID, timestamptz), keys, what happens on delete and why, unique rules (one membership per
   user per project, one Owner per project, one row number per import, unique normalised email), checks (title length,
   allowed values), soft delete, `version` on every aggregate's main table.
4. **activity_logs**: built from domain events (actor, action = event name, item id, project id, time, extra details
   without secrets) and protected from edits. **outbox_messages**: id, type, payload, time, published time, attempts.
5. **Indexes**, each tied to the query it speeds up (task list filters/sort/search, activity by project and time, outbox
   polling, imports).
6. **Assignee must be a member**: checked in code when assigning, cleaned up by the unassign policy (#8). Consider a
   database safety net and say why we do or don't add it.

**Done when:** every foreign key has a delete rule with a reason, and every index names the query it serves.
**Review focus:** table ↔ aggregate mapping; cascade vs restrict; soft delete on tasks.

---

### D4 — API draft and error rules `[x]`

**Depends on:** D1, D3
**Produces:** `docs/api.md`
**Read first:** NestJS OpenAPI intro; OWASP REST Security cheat sheet; book ch. 8.

**Steps:**
1. **Every endpoint** from assignment §8 with: request and response shape, status codes, required role, behaviour in an
   archived project, paging/sorting/filtering (`page`, `limit ≤ 100`, `items`, `total`), error codes. Names from the glossary.
2. **Error format** `{ code, message, requestId, details? }` and the full list of codes with their HTTP status, e.g.
   VALIDATION_FAILED 400, UNAUTHENTICATED 401, CSRF_INVALID 403, FORBIDDEN 403, NOT_FOUND 404,
   TASK_INVALID_TRANSITION 409, VERSION_CONFLICT 409, PROJECT_ARCHIVED 409, RATE_LIMITED 429.
3. **401 / 403 / 404 rules** (#9). What the UI shows while a removed member's tasks are not yet unassigned (#36).

**Done when:** someone could build the frontend from this document alone.
**Review focus:** status codes for an archived project and for trying to remove the Owner.

---

### D5 — Architecture decision records (ADRs) `[~]`

**Depends on:** D0–D4
**Produces:** `docs/adr/NNNN-title.md`, each with: context · options · decision · consequences (with book chapters).

| ADR | Topic | Based on |
|---|---|---|
| 0001 | Modular monolith; bounded contexts as module boundaries | #18, #37; ch. 3, 14 |
| 0002 | Aggregate boundaries; one aggregate per transaction, and the exceptions | #49, #19; ch. 6 |
| 0003 | Transactions: unit of work, isolation level, version check, read lock, events in the same transaction | #35; ch. 5–6 |
| 0004 | FSD + server rendering + cache, incl. the `_app` / `_pages` naming | #12 |
| 0005 | File storage and queue reliability: storage port, cleanup, outbox, at-least-once | #10, #31; ch. 9 |
| 0006 | Auth: cookies, token rotation, CSRF, per-IP and per-account limits | #5–#7 |
| 0007 | API contracts generated from OpenAPI | #13; ch. 4 |
| 0008 | Which business-logic pattern each module uses | #16; ch. 5–6, 10 |
| 0009 | Domain events → activity log; event sourcing considered | #17; ch. 7 |
| 0010 | Eventual consistency via policies (unassign, import) | #8, #34; ch. 9 |

**Done when:** every "choose and document" item in the assignment points to an ADR or `docs/decisions.md`.
**Review focus:** can you defend each ADR in your own words?
