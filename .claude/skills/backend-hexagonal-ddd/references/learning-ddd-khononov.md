# Learning Domain-Driven Design (Vlad Khononov, O'Reilly 2021) — distilled notes

**This is the primary DDD reference for this project.** The Fowler bliki pages in the assignment are short overviews;
where they and this book differ in emphasis, follow the book. Notes are paraphrased with chapter pointers. If the author's
copy of the book is at `docs/books/learning-ddd.pdf` (git-ignored, never committed), re-read the referenced chapter before
a subpart that depends on it.

The book's own summary of its journey (Appendix A): the author went from "aggregates everywhere" to
"ubiquitous language everywhere". DDD is about letting the business domain drive design decisions; aggregates and value
objects are tools, not the goal (ch. 13 "Pragmatic DDD").

---

## Part I — Strategic design ("what" and "why")

### Ch. 1 Business domains and subdomains
- **Business domain** = the company's main area of activity (here: managing team work/projects).
- **Subdomain** = a finer-grained business capability; practically, a set of coherent use cases with the same actor,
  entities and closely related data. Stop decomposing when finer splits give no new design insight.
- Three types:

| Type | Competitive advantage | Logic complexity | Volatility | Implementation |
|---|---|---|---|---|
| Core | yes | high | high | in-house, best engineers, most advanced techniques |
| Generic | no | high (but solved) | low | buy / adopt existing solution |
| Supporting | no | low (CRUD/ETL) | low | in-house or outsource, simple patterns |

- Tests to tell them apart: "could it be sold as a side business?" → core; "is hacking it ourselves cheaper than integrating
  a ready solution?" → supporting, else generic. Core is not necessarily technical.
- **Domain experts** = the people who own the business knowledge (requirement authors or end users), not analysts/engineers.

**Our project's subdomain map (to confirm in D1):**

| Subdomain | Type | Why |
|---|---|---|
| Task workflow (lifecycle, transitions, assignment, concurrency) | core | the rules that make a tracker useful; most invariants; changes most |
| Project membership & access (roles, owner rules, archive) | core | security-critical rules with invariants |
| Bulk task import | supporting (borderline core) | ETL-like, but a long-running, failure-tolerant process |
| Comments, attachments, activity feed | supporting | mostly CRUD + validation |
| Identity & authentication | generic | everybody does it the same way → use proven libraries/algorithms (Argon2id, JWT libs); we implement it only because the assignment requires it |
| File storage, rate limiting, queueing | generic | adopted solutions: filesystem volume, Nginx `limit_req`, BullMQ |

### Ch. 2 Ubiquitous language
- One language shared by domain experts and engineers, used in conversations, docs, tests **and code** — no translation
  chain (expert → analyst → requirements → design → code), because each translation loses knowledge.
- Business terms only: no technical jargon ("record in table X" is not domain language).
- Each term has exactly one meaning (resolve **ambiguous** terms by splitting them) and two terms never mean the same thing
  (**synonyms** usually hide different concepts, e.g. visitor vs account).
- A model is a purposeful simplification (map analogy): include only what the problem needs.
- Keep a glossary (shared, everyone edits) for nouns; capture **behaviour** with scenarios/tests in the same language
  (Gherkin-style Given/When/Then). Glossary ≠ usage — the language must be spoken.
- Non-English teams: at least use English nouns for entities.
- **Project action**: `docs/ubiquitous-language.md` = glossary + behaviour scenarios; test names read as UL scenarios
  ("Given a task In Review, when a Member moves it to In Progress, then …"). No technical words in the glossary
  (outbox, row, DTO, table are not domain terms).

### Ch. 3 Bounded contexts
- When experts' mental models conflict (same word, different meaning — "lead" in marketing vs sales), split the language
  into several smaller ones, each valid inside its **bounded context**. A UL is ubiquitous only inside its context.
- **Subdomains are discovered** (business strategy); **bounded contexts are designed** (our decision). 1:1 mapping is allowed
  but not required.
- Size is not the goal; usefulness is. Wider contexts = harder to keep consistent; smaller = more integration cost. Never
  split a set of coherent use cases across contexts.
- A bounded context is a **physical** boundary (deployable/project) and an **ownership** boundary (one team; one team may own
  several). Subdomains inside it are **logical** boundaries (modules).
- Project note: we have one team and one deployable (modular monolith) — our contexts are module boundaries in one
  codebase, enforced by lint; ADR 0001 explains the trade-off.

### Ch. 4 Integrating bounded contexts — context map patterns
- **Cooperation**: *Partnership* (ad-hoc two-way coordination, needs good communication + CI); *Shared kernel* (a small
  co-owned piece of model, ideally only integration contracts; justified when duplication costs more than coordination).
- **Customer–supplier**: *Conformist* (downstream accepts upstream model as is); *Anticorruption layer* (downstream translates
  upstream model into its own — use when downstream is core, upstream is messy or changes often); *Open-host service*
  (upstream exposes a **published language** decoupled from its internal model, can version it).
- **Separate ways**: duplicate instead of integrate (never for core subdomains).
- A **context map** draws contexts + these relationships; keep it updated.
- **Project context map (to confirm in D1):** Identity is upstream, exposing an open-host service (a small published
  `UserDirectory` contract: find user by email, get display name). Project Management consumes it through an
  anticorruption layer (adapter translating Identity users into PM `Member` candidates). Imports is downstream of Project
  Management and conformist to its task language (it calls PM's application use case to create tasks). Within one team the
  relationship is effectively a partnership; the patterns still keep contracts explicit.

---

## Part II — Tactical design ("how")

### Ch. 5 Simple business logic
- **Transaction script**: one procedure per operation; the only hard requirement is transactional behaviour — all or
  nothing. Easy to get wrong:
  1. several writes without a transaction;
  2. DB write + message publish (no distributed transaction) → use the **outbox**;
  3. "implicit distributed transaction": the caller may retry after a lost response → make operations **idempotent** or
     use **optimistic concurrency** (pass the expected value/version).
- **Active record**: data structures with CRUD methods coupled to the ORM; logic still in transaction scripts.
- Both fit supporting subdomains / generic integrations; never core. "Be pragmatic": relax guarantees only after evaluating
  business impact.

### Ch. 6 Complex business logic — the domain model
- Domain model = plain objects (no infrastructure) with behaviour + data, speaking the UL. Building blocks:
- **Value object**: identified by its values, immutable, equality by value, carries behaviour that manipulates the value
  (not only validation). Use them "whenever you can" — cures primitive obsession. IDs are value objects too
  (`TaskId`, `ProjectId`).
- **Entity**: has an identity field that doesn't change; mutable. Entities are used **only inside aggregates**.
- **Aggregate**: an entity that is a **consistency boundary**. State changes only through its public commands (methods or
  command objects); outside code may only read. The application layer just loads → executes command → saves → returns.
  - Must have **optimistic concurrency**: a version incremented on every update and checked in the `UPDATE … WHERE version =`.
  - Is the **transaction boundary**: **one aggregate instance per database transaction**. Needing to commit several
    aggregates together signals wrong boundaries.
  - Is a hierarchy of entities/VOs that must be **strongly consistent** for its rules; keep it as **small** as possible;
    reference other aggregates **by ID**. Test: would eventually-consistent data here let the aggregate make a wrong decision?
  - Has one **aggregate root** = its only public interface.
- **Domain events**: past-tense business facts with all relevant data (`TicketEscalated`), part of the aggregate's public
  interface; other components subscribe.
- **Domain service**: stateless home for logic that belongs to no single aggregate, typically reading several aggregates to
  calculate something. Not a loophole for modifying several aggregates in one transaction.
- Why it works: invariants reduce the system's degrees of freedom → less complexity.
- The application layer is itself a set of transaction scripts around aggregates.

### Ch. 7 Event-sourced domain model
- Persist the sequence of domain events instead of state; project state (and any number of other models) from them;
  append-only event store with expected-version concurrency.
- Pros: time travel, deep insight, built-in strongly consistent **audit log**, smarter conflict handling.
  Cons: learning curve, evolving event schemas, architectural complexity (needs CQRS for queries).
- The book's critique of alternatives for audit: a text log file is inconsistent; "insert a log row in the same transaction"
  is consistent but **easy to forget** and its schema decays; DB triggers capture *what* changed but not *why*.
- **Project decision (author's choice, see decisions #17)**: state-based aggregates that **record domain events**; the
  persistence adapter writes those events to `activity_logs` in the same transaction automatically. This keeps the *why*
  (business event names) and can't be forgotten, without full event sourcing. ADR 0009 records why event sourcing was not
  chosen (learning curve + CQRS projections for lists/search).

### Ch. 8 Architectural patterns
- **Layered** (presentation → business logic → data access, optional service/application layer): good for transaction
  script / active record; awkward for a domain model.
- **Ports & adapters**: merge presentation + data access into "infrastructure", invert dependencies (DIP) so business logic
  depends on nothing; business/application layer defines **ports**, infrastructure implements **adapters**, wired by DI.
  **Hexagonal, onion and clean architecture are the same pattern with different names**; application layer = service layer
  = use case layer; business logic layer = domain layer = core. Required for a domain model.
- **CQRS**: one strongly consistent command model + any number of read models (projections), rebuilt synchronously
  (checkpoint catch-up) or asynchronously. Commands may return data from the strongly consistent model. Needed for
  event sourcing; optional otherwise. Our task list queries read tables directly (a read path that bypasses aggregates) —
  call it a "query side", not full CQRS.
- **Scope**: these patterns are not system-wide or even context-wide rules; pick per module/subdomain ("architectural
  slices"). Vertical module boundaries keep a monolith modular.

### Ch. 9 Communication patterns
- Model translation (for ACL/OHS): stateless (proxy, API gateway, message proxy) or stateful (batching, unifying sources).
  Don't publish internal domain events as-is — translate them into a published language (**public vs private events**).
- Publishing domain events: never from inside the aggregate, never "commit then publish" →
  **Outbox**: state + events committed in one transaction; a relay (polling or log tailing) publishes and marks them;
  delivery is **at least once** → consumers must deduplicate.
- **Saga**: long-running process across several transactions; listens to events, issues commands, issues compensating
  actions on failure; the involved states are only eventually consistent. Don't use sagas to patch wrong aggregate
  boundaries.
- **Process manager**: a saga with its own state and branching logic, explicitly started (not by a single event), often
  implemented as an aggregate. → Our CSV **Import** is a process manager: an `Import` aggregate holds the process state
  (status, counters, cursor) and drives task creation batch by batch.

---

## Part III — DDD in practice

### Ch. 10 Design heuristics (decision trees)
- Bounded contexts: when knowledge is low/volatile (core), start **wide**; decompose later — refactoring logical
  boundaries is cheap, physical ones expensive.
- Business logic pattern: money/audit/deep-analysis → event-sourced domain model; complex logic → domain model; complex
  data structures → active record; else → transaction script.
- Architecture: event-sourced → CQRS; domain model → ports & adapters; active record → layered + service layer;
  transaction script → minimal layered.
- **Testing strategy**: domain model → **testing pyramid** (aggregates and VOs are perfect units); active record → testing
  diamond (integration-heavy); transaction script → reversed pyramid (end-to-end heavy).
- Use the mismatch between the pattern the code needs and the assumed subdomain type as a signal to revisit the analysis.
- **Project note (decision #16)**: the assignment requires DDD + hexagonal for the whole backend, so we use the domain model
  pattern and ports & adapters in every module. ADR 0008 lists, per module, what the book's tree would pick, so the author
  can discuss "which abstractions could be removed" at the defense (comments/activity would be transaction scripts).

### Ch. 11 Evolving design decisions
- Subdomain types change (core↔generic↔supporting); the "pain" of a design that no longer fits is the signal.
- Migration paths: transaction script → active record → domain model (make setters private, move logic inside, find
  smallest consistency boundaries) → event-sourced (generate past events or a migration event).
- Growth: keep re-checking subdomain, context and aggregate boundaries; eliminate accidental complexity.

### Ch. 12 Event storming
Ten steps, coloured stickies: 1 unstructured exploration of **domain events** (orange, past tense) · 2 **timelines**
(happy path first, then alternatives) · 3 **pain points** (pink diamonds) · 4 **pivotal events** (context/phase changes →
context-boundary hints) · 5 **commands** (blue, imperative) + **actors** (small yellow) · 6 **policies** (purple: "when event X
then command Y") · 7 **read models** (green: what the actor looks at before deciding) · 8 **external systems** (pink) ·
9 **aggregates** (big yellow: commands in, events out) · 10 **bounded contexts** (groups of related aggregates/policies).
The value is the shared understanding and the language; not useful for trivial sequential processes.
→ Subpart D0 produces this as `docs/event-storming.md` (Mermaid/whiteboard), Claude drafts, the author corrects.

### Ch. 13 DDD in the real world
- Analyse first: business domain, subdomains and their types, current design. Modernise with strangler + ACL/OHS.
- **Pragmatic DDD**: you don't have to use every tool; DDD = business domain drives design decisions.

## Part IV — Related patterns (only what matters here)
- **Ch. 14 Microservices**: microservices are bounded contexts, but not every bounded context should be a microservice; a
  bounded context is the widest valid monolith. Aim for **deep modules** (simple interface, rich logic). Aggregate-sized
  services are usually too shallow; subdomain-aligned services are the safest heuristic. → Answer to "how to scale to
  several hosts": scale the monolith horizontally first (stateless API replicas + shared storage); split later along
  subdomain boundaries.
- **Ch. 15 Event-driven architecture**: three event types — event notification (minimal, consumer queries for details),
  event-carried state transfer (state snapshot/delta for local caches), domain event (business fact). Assume the worst:
  slow network, crashes, duplicates, out-of-order delivery → outbox, deduplication, sagas. Keep a small set of **public**
  events separate from private ones.

## Quick self-check (defense prep)
1. Subdomain vs bounded context? (discovered vs designed)
2. Why one aggregate per transaction, and where do we break it on purpose? (new tasks in an import batch — nobody else can
   touch them; ADR 0002)
3. Why is "member removed → tasks unassigned" eventually consistent? (two aggregates → domain event + outbox + policy)
4. Why are Hexagonal and Clean "the same"? (ch. 8 variants)
5. Which modules would the book implement as transaction scripts, and why do we still use a domain model? (ADR 0008)
6. Why is the activity log driven by domain events instead of manual inserts? (ch. 7 critique)
7. Is the CSV import a saga or a process manager? (process manager: explicit start, own state, branching)
