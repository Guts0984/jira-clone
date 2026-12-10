# Architecture

Built up section by section: D1 = §1–6 (business domain, contexts, aggregates), D2 = §7–12 (system diagrams, modules, dependency rules, FSD map, flows).
Words come from `docs/ubiquitous-language.md`. Book = Khononov, *Learning Domain-Driven Design*.

---

## 1. Business domain and subdomains (D1)

**Business domain:** helping a team organise its work into projects and tasks.

Subdomains are **found**, not designed (book ch. 1). The book's tests:
- **Core**: gives the product its edge, complex, changes often → build it ourselves with the richest model.
- **Generic**: complex but already solved the same way everywhere → use proven solutions.
- **Supporting**: needed but simple and no edge → simplest thing that works.

| Subdomain | Type | Why | What it means for the build |
|---|---|---|---|
| Task workflow (statuses, transitions, assignee, concurrent edits) | **Core** | This is what makes a tracker useful; most rules live here; most likely to change (new statuses, rules per project). | Domain model with value objects; most unit tests. |
| Membership & access (roles, Owner rules, archive) | **Core** | Every action depends on it; mistakes leak data. Rules compare members with each other. | Domain model; members inside the Project aggregate. |
| Bulk import | **Supporting** (#41) | No edge on its own: reading a file and creating tasks. Hard parts (resume, retries) are reliability, not business rules. | Process manager; the book would allow simpler code, we keep the same structure (#16). |
| Comments, attachments | **Supporting** | Create / edit / delete with a few ownership rules. | The book would pick transaction scripts; we keep the domain model (#16, ADR 0008). |
| Activity | **Supporting** | Read-only list built from events; no rules of its own. | A read model, not an aggregate (#17). |
| Identity & sessions | **Generic** | Everyone does it the same way; mistakes are security bugs. | Use proven algorithms and libraries (Argon2id, standard token handling); built here only because the assignment asks. |
| File storage, rate limiting, background work | **Generic** | Solved problems. | Adopt: file volume behind a storage port, Nginx limits, BullMQ. |

---

## 2. Bounded contexts (D1)

Contexts are **designed** (book ch. 3): we draw them where the language changes. One team and one deployable, so each
context is a set of modules in one codebase, kept apart by import rules (ADR 0001).

| Context | Purpose | Subdomains | Aggregates | Offers to others |
|---|---|---|---|---|
| **Identity** | Who you are | Identity & sessions | User, Session | `UserDirectory`: find a User by email; display names for a list of User ids |
| **Project Management** | What the team works on and who may do what | Task workflow, membership & access, comments, attachments, activity | Project (with members), Task, Comment, Attachment | Use cases for creating tasks and reading a member's role (used by Imports) |
| **Imports** | Turning a file into tasks | Bulk import | Import | Import progress and report (to the UI only) |

**Where the language changes:** "User / email / session" (Identity) becomes "member / role" once a User is added to a
project; "task" becomes "row / batch / report" inside an import.

**The book's alternative (#37):** start wide, with Imports as a module of Project Management, because its only output is
tasks and its permission rule is a PM role. We keep three contexts as the assignment suggests; moving Imports inside PM
later is a cheap change because it is only a module boundary (book ch. 10–11).

---

## 3. Context map (D1)

```mermaid
flowchart LR
    ID["Identity<br/>(open-host service: UserDirectory)"]
    PM["Project Management<br/>(anticorruption layer for users)"]
    IM["Imports<br/>(conformist)"]
    ID -- "UserDirectory: find by email, display names" --> PM
    PM -- "create tasks, read member role, is project archived" --> IM
```

Upstream on the left, downstream on the right.

| Relation | Pattern (book ch. 4) | What it means here |
|---|---|---|
| Identity → Project Management | **Open-host service** + **anticorruption layer** | Identity publishes a small, stable `UserDirectory` contract instead of its internal User. PM translates the answer into its own idea of a member candidate, so password or session details can never leak into PM. |
| Project Management → Imports | **Conformist** | Imports uses PM's words and rules as they are (Task, Priority, roles). It creates tasks through PM's use case, so every task rule still applies. |

**Events between contexts (#50, finding from D1):** today **no event crosses a context boundary**. The two events that go
through the outbox, *Member Removed* and *Import Requested*, stay inside their own context. They use the outbox so the
follow-up runs reliably in the worker, not to talk to another context. Contexts talk through direct calls (`UserDirectory`, PM
use cases). If a cross-context event is ever needed (e.g. "Project Archived" for Imports), it would be a separately
named **public** event, not PM's internal one (book ch. 9, 15).

---

## 4. Aggregates (D1)

An aggregate is the unit that must be **exactly up to date** when it decides, and the unit saved in **one change**
(book ch. 6). Test for every boundary: *if this data were a moment out of date, could the rule be broken?*
Yes → it belongs inside. No → keep it outside and reference it by id. Each aggregate has a **version** (#35).

| Aggregate | Holds | Rules it guards | Why the boundary is here |
|---|---|---|---|
| **Project** (#49) | details, archived flag, **members** (User id + role) | exactly one Owner; Owner never removed or changed (#25); Admin only manages Member role and Viewers (#24); one membership per User; archived → nothing changes, archive is final (#23); only the Owner archives | The member rules compare members with each other. Two Admins acting at the same moment on a stale list could break "exactly one Owner". Projects have few members, so loading them is cheap. |
| **Task** | title, description, status, priority, assignee (User id), due date, deleted flag | field limits; allowed transitions; no change after delete; no overwrite of a newer version | A task's rules never look at other tasks. A project can have thousands of tasks, so they can't live inside Project (assignment §5.2). |
| **Comment** | text, Author, task id | only the Author edits; Author, Owner or Admin deletes | Comments don't constrain each other or the task. If they were inside Task, adding a comment would conflict with someone moving the task. |
| **Attachment** | name, type, size, storage reference, Uploader, task id | ≤ 10 MiB; PDF/PNG/JPEG; Uploader, Owner or Admin deletes | Same as Comment. The file bytes live outside, behind the storage port. |
| **Import** (process manager) | Requester, project id, import status, counters, position in the file, report | status only moves forward to a final one; each row counted once; processed = succeeded + failed ≤ total | Its state changes every batch, independent of anything else. It **drives** the process (book ch. 9). |
| **User** | email, password (hashed), display name (#46) | email well-formed; display name 1–100 | One person's account; no rule needs other Users, except unique email (below). |
| *Login attempts* (not an aggregate, #52) | failed-login count and lock **per email** | lock after too many failures | Kept apart from User so emails nobody registered are throttled too, and the lock reveals nothing. Changed only by single atomic updates. |
| **Session** | User id, expiry, ended?, which session it replaced | one refresh per refresh secret; reuse ends all the User's sessions (#47) | One per device, so a User can be logged in on several devices. |

---

## 5. Rules that span aggregates (D1)

Rules that need more than one aggregate can't be guarded by a single aggregate. Each is handled one of three ways:
**read** the other aggregate at decision time, a **policy** that follows up later, or a **documented exception**.

| Rule | Aggregates | How it's handled | Consistency |
|---|---|---|---|
| The actor may do this (role, not archived) | Project → any | **Read** the actor's membership and the project at the start, with a read lock on the membership (#35) | Immediate |
| Assignee must be a member of the task's project | Project → Task | **Read** Project when assigning (domain service *AssigneeEligibility*) | Immediate at assign time |
| Removed member's tasks get unassigned | Project → Task | **Policy** *when Member Removed → Unassign Task*, one task per change, via outbox (#8, #21, #22) | Eventual (#36) |
| Comment / attachment belongs to a task in this project | Task → Comment, Attachment | **Read** the task (in this project, not deleted) | Immediate |
| Comments / attachments of a deleted task are hidden | Task → Comment, Attachment | **Read** side filters by the task's deleted flag (#32); nothing is changed | Immediate |
| Import may continue (rights, not archived) | Project → Import | **Read** before each batch (#34) | Checked per batch |
| An import batch creates many tasks | Import → Task | **Documented exception**: ~500 *new* tasks and the import's counters saved together (#19). New tasks have no other writers. | Immediate |
| Email unique across all Users | User ↔ User | Database uniqueness on the normalised email (D3) | Immediate |
| Reuse of a refresh ends all the User's sessions | Session ↔ Session | **Documented exception** (#47): all sessions of one User ended in one step | Immediate |
| Every change leaves an activity entry | any → Activity | Not a rule between aggregates: events are written in the **same** change (#17) | Immediate |

---

## 6. Rule coverage (D1 "done when")

Every rule from assignment §4, and where it lives. *Aggregate* = guarded by the aggregate itself; *use case* = checked
by the application before calling the aggregate; *policy* = a follow-up.

| Rule (§4) | Lives in | Scenario |
|---|---|---|
| Unique normalised email | Database uniqueness + User | UL §3.10 |
| Temporary lock after failed logins (per account) | Login attempts per email (#52) | UL §3.10 |
| Refresh rotation, reuse ends sessions | Session aggregate + exception #47 | UL §3.10 |
| Roles per project | Project aggregate (members) | UL §3.4 |
| Role table (who may do what) | Use case, via *ProjectPermissions* (role → allowed actions) | UL §3.4 |
| Admin limits; exactly one Owner; Owner not removable | Project aggregate | UL §3.5 |
| Archived = read-only; only Owner archives; final | Project aggregate (+ use cases read it for other aggregates) | UL §3.6 |
| Outsider sees nothing even with a known id | Use case (membership read → "not found", #9) | UL §3.4 |
| Task fields and limits; priorities | Task aggregate (value objects) | UL §3.2 |
| Allowed transitions | Task aggregate (Task status value object) | UL §3.1 |
| Assignee must be a member | Use case + *AssigneeEligibility* (read Project) | UL §3.3 |
| Removed member → unassign | Policy (#8) | UL §3.3 |
| Soft delete | Task aggregate | UL §3.2 |
| No overwrite of newer version | Every aggregate (version check on save) | UL §3.1 |
| Change + activity entry together | Saving the aggregate (#17) | UL §3.8 |
| Comment: only Author edits; Author/Owner/Admin delete | Comment aggregate | UL §3.7 |
| Attachment: size, type; Uploader/Owner/Admin delete | Attachment aggregate | UL §3.7 |
| Task belongs to the project (nested items) | Use case (read Task) | UL §3.7 |
| Activity immutable | No change action exists; guarded in the database (D3) | UL §3.8 |
| Import file limits and header | Use case *Request Import* + Import aggregate | UL §3.9 |
| Row validity; valid rows become To Do tasks | Import process (PM's task rules via conformist call) | UL §3.9 |
| Import status, counters, report | Import aggregate | UL §3.9 |
| No duplicates on retry / restart | Import aggregate (each row once) + database uniqueness per row number (D3) | UL §3.9 |
| Rights / archive re-checked during import | Policy guard before each batch (#34) | UL §3.9 |

---

## 7. System context (D2)

C4 level 1: who uses the system and what it talks to.

```mermaid
flowchart LR
    U["Team member<br/>(Owner, Admin, Member role, Viewer)<br/>uses a web browser"]
    S["Project Management Platform<br/>projects, tasks, members, comments,<br/>attachments, activity, CSV import"]
    O["Operator<br/>runs it with Docker Compose,<br/>backups, failure labs"]
    U -- "HTTPS: pages and /api/v1" --> S
    O -- "docker compose, psql, backups" --> S
```

**No external systems:** no e-mail, payment or third-party service (event storming §4). Everything the platform needs runs
inside it.

---

## 8. Containers (D2)

C4 level 2: the running parts. Nginx is the only public entry point.

```mermaid
flowchart LR
    B["Browser"]
    subgraph Docker["Docker Compose network"]
        N["nginx<br/>edge proxy, per-IP auth rate limit"]
        W["frontend<br/>Next.js, server rendering"]
        A["backend × N<br/>NestJS HTTP API"]
        K["worker<br/>NestJS, outbox relay + BullMQ consumers"]
        M["migrate<br/>one-shot, runs migrations"]
        P[("postgres<br/>all business data,<br/>activity, outbox")]
        R[("redis<br/>BullMQ jobs only")]
        V[("uploads volume<br/>attachment and import files")]
    end
    B -- "HTTPS" --> N
    N -- "/api/*" --> A
    N -- "everything else" --> W
    W -- "server-side fetch, internal URL" --> A
    A --> P
    A --> V
    K --> P
    K --> R
    K --> V
    M --> P
```

| Container | Does | Scales? | Keeps state? |
|---|---|---|---|
| nginx | Only public port. `/api/` → backend, rest → frontend. Per-IP limit on login/register/refresh (#5). Overwrites `X-Forwarded-For`. | 1 | No |
| frontend | Next.js pages; server-renders the first view by calling the backend on its internal URL with the user's cookies. | yes | No |
| backend | HTTP API: all use cases. **Never talks to Redis** (P3): it writes outbox rows, the worker does the rest. | yes (stateless) | No |
| worker | Outbox relay (polls Postgres, pushes jobs to BullMQ), member-removed policy, CSV import process. | yes (jobs are locked) | No |
| migrate | Runs database migrations once, then exits. Others start after it succeeds. | one-shot | No |
| postgres | Single source of truth, incl. activity and outbox. | 1 | **Yes** (named volume) |
| redis | Queue transport only. AOF on (fsync every second); a job lost anyway is re-sent from the outbox (#66). No business data lives only here. | 1 | Yes (AOF), but recoverable |
| uploads volume | File bytes, shared by backend (attachments, import files) and worker (reads import files). | — | **Yes** |

---

## 9. Backend modules (D2)

Code lives in `packages/backend-core` (shared by backend and worker); HTTP adapters in `apps/api`, queue consumers in
`apps/worker`. Every module has the same folders (#16): `domain`, `application`, `infrastructure`, plus `presentation`
in the app that serves it.

| Context | Module | Our pattern (#16) | Book's decision tree would pick (ch. 10) | Architecture | Tests (book ch. 10) |
|---|---|---|---|---|---|
| Identity | `users` | Domain model (User: email) + login attempts per email | Active record: generic, little logic, use proven libraries | Ports & adapters | Pyramid: unit (Email, lock rule) + integration (unique email) |
| Identity | `sessions` | Domain model (Session: rotation, reuse) | Transaction script | Ports & adapters | Pyramid + e2e for AC01 (old refresh fails) |
| Project Management | `projects` | Domain model (Project + members) | **Domain model** (core) | Ports & adapters | Pyramid: many unit tests on member rules |
| Project Management | `tasks` | Domain model (Task, status value object) | **Domain model** (core) | Ports & adapters | Pyramid: unit (transitions) + integration (AC03–AC05) |
| Project Management | `comments` | Domain model (small) | Transaction script (supporting, CRUD) | Ports & adapters | Fewer unit, more integration |
| Project Management | `attachments` | Domain model (small) + storage port | Transaction script | Ports & adapters | Integration + e2e (AC09) |
| Project Management | `activity` | **Query side only** (no aggregate) | Transaction script / read model | Query port straight to tables | Integration |
| Imports | `imports` | Domain model (Import as process manager) | Domain model is justified by the state machine; supporting type would suggest simpler | Ports & adapters | Unit (counters, status) + integration (resume, no duplicates, AC10–AC11) |
| — | `platform` | Not a module of business: unit of work, outbox writer, domain event base, clock | — | Shared technical kernel | Integration |

**For ADR 0008:** rows where "our pattern" ≠ "book's pick" (users, sessions, comments, attachments) are the
"abstractions you could remove" answer at the defense.

---

## 10. Backend dependency rules (D2)

What dependency-cruiser enforces in CI (I6). Arrows = "may import".

```mermaid
flowchart TB
    PR["presentation<br/>(apps/api HTTP, apps/worker consumers)"]
    AP["application<br/>use cases, ports, policies"]
    DO["domain<br/>aggregates, value objects, events, errors"]
    IN["infrastructure<br/>TypeORM, storage, BullMQ adapters"]
    MOD["module composition root<br/>*.module.ts: binds ports to adapters"]
    PR --> AP
    AP --> DO
    IN --> AP
    IN --> DO
    MOD --> PR
    MOD --> AP
    MOD --> IN
```

| Rule | Allowed | Forbidden |
|---|---|---|
| Domain is plain TypeScript | own domain, `platform/domain` | `@nestjs/*`, `typeorm`, `bullmq`, `ioredis`, `express`, any `application` / `infrastructure` / `presentation` |
| Application knows only the domain and its own ports | domain, own ports | `infrastructure`, `presentation`, ORM, framework (use cases are wired with factories) |
| Infrastructure implements ports | application ports, domain | `presentation` |
| Presentation only translates | application (use cases, command/result types) | domain internals, `infrastructure` |
| Between modules of one context | the other module's `application/index.ts` | its domain, repositories, ORM entities |
| Between contexts | Identity → `UserDirectory` contract only (#51); Imports → PM's public use cases | anything else |
| Everywhere | — | import cycles, `forwardRef` |

A test fixture with one forbidden import proves the rule fails the build (AC14).

---

## 11. Frontend FSD map (D2)

Layers import only downward: `_app → _pages → widgets → features → entities → shared` (#12). Slices are named with
glossary words. Rule of thumb from the FSD docs: *not everything needs to be a feature*. A block moves out of its
page only when a second place needs it.

**Routes** (`apps/web/app`, thin re-exports): `/login`, `/register`, `/projects`, `/projects/[projectId]` (tasks),
`/projects/[projectId]/tasks/[taskId]`, `/projects/[projectId]/members`, `/projects/[projectId]/activity`,
`/projects/[projectId]/import`, `/projects/[projectId]/settings`.

| Layer | Slice | What it holds | Why here |
|---|---|---|---|
| `_app` | (segments only) | Query client provider, global styles, toasts | App-wide setup |
| `_pages` | `login` | Log in **and** register forms (P8) | FSD auth guide: one page slice for both; not reused elsewhere |
| `_pages` | `projects` | My projects list, create project dialog | Only page that creates projects |
| `_pages` | `project-tasks` | Board + list views, URL filters, server prefetch | The board is most of this page and isn't reused → **not** a widget |
| `_pages` | `task-details` | Task fields, comments, attachments | Comments/attachments UI is only here → stays in the page |
| `_pages` | `project-members` | Members list, add / change role / remove | Only page that manages members |
| `_pages` | `project-activity` | Activity list | Only here |
| `_pages` | `project-import` | File upload, progress polling, report | Only here |
| `_pages` | `project-settings` | Project details form, archive | Only here |
| `widgets` | `project-shell` | Project header, tabs, my role, archived banner, log-out button | Wraps **every** project page → reused |
| `features` | `change-task-status` | Optimistic status change (+ drag-and-drop uses the same mutation) | Used on the board, the list and task details |
| `features` | `edit-task` | Create / edit task form (title, description, priority, assignee, due date) | Used from the board dialog and task details |
| `features` | `log-out` | Log out + clear the query cache | Used in `project-shell` and on `projects` |
| `entities` | `task` | Task types, query keys, status/priority badges, task card | Shown everywhere tasks appear |
| `entities` | `project` | Project types, queries | |
| `entities` | `member` | Members query, role badge | Assignee picker, members page, shell |
| `entities` | `user` | Current user query (`/me`) | |
| `entities` | `comment`, `attachment`, `activity`, `import` | Types, queries, small display parts; `import` knows which statuses are final | One business concept each |
| `shared` | (segments only) | `api` (browser client, server client in `index.server.ts`, generated contracts), `ui` (shadcn), `lib`, `config`, `routes` | No business logic |

---

## 12. Main flows (D2, drafts)

Shaded boxes = **one database transaction**. Anything between two boxes is **eventually consistent**.

### 12.1 Log in and refresh

1. Log in: password checked (Argon2id), a Session is created, cookies are set (access, refresh, CSRF).
2. Access expires → the API answers 401 → the browser refreshes **once** for all waiting requests → retries.
3. Refresh **rotates**: the old Session is ended and a new one replaces it. Using an old refresh again ends **all** the
   User's sessions (#47).

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as nginx
    participant A as backend
    participant P as postgres
    B->>N: POST /auth/login (email, password)
    N->>A: forward (per-IP limit)
    rect rgb(225, 240, 255)
    A->>P: check lock for this email, load User, verify password
    A->>P: create Session, reset login attempts for this email
    end
    A-->>B: 200 + cookies (access, refresh, CSRF)
    B->>A: GET /projects (access expired)
    A-->>B: 401
    B->>A: POST /auth/refresh (one shared call)
    rect rgb(225, 240, 255)
    A->>P: end old Session, create new Session
    end
    A-->>B: 200 + new cookies
    B->>A: retry GET /projects
    Note over B,A: Old refresh used again: all sessions of the User end, browser goes to /login
```

Decided (#67): a successful login creates the Session and resets the email's login attempts in **one** transaction. The
new Session has no other writer and the attempts counter isn't an aggregate.

### 12.2 Change task status (assignment §5.3)

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as backend
    participant P as postgres
    B->>B: show new status at once (optimistic)
    B->>A: PATCH /tasks/:taskId/status (status, version) + CSRF
    A->>A: validate input, check access cookie and CSRF
    rect rgb(225, 240, 255)
    A->>P: read actor's membership FOR SHARE (not a member: 404)
    A->>P: read project (archived: 409), check role (403)
    A->>P: load Task (missing: 404)
    A->>A: Task.changeStatus (not allowed: 409)
    A->>P: UPDATE task WHERE version matches (0 rows: 409)
    A->>P: insert activity entry from Task Status Changed
    end
    A-->>B: 200 task with new version
    B->>B: keep new status, or roll back and show a message on error / 409
```

One transaction: if the activity entry fails, the status change is undone (AC05). The read lock makes a concurrent
"remove member" wait (#35).

### 12.3 Member removed → tasks unassigned

```mermaid
sequenceDiagram
    participant A as backend
    participant P as postgres
    participant K as worker
    participant R as redis
    rect rgb(225, 240, 255)
    A->>P: Project.removeMember, save with version
    A->>P: activity entry + outbox row Member Removed
    end
    K->>P: poll outbox FOR UPDATE SKIP LOCKED
    K->>R: add job, mark outbox row sent
    R-->>K: deliver job (at least once)
    loop each task still assigned to that person
        rect rgb(225, 240, 255)
        K->>P: still not a member and still assignee? (#21)
        K->>P: Task.unassign, save with version, activity entry
        end
    end
    K->>P: mark outbox row processed (else re-sent later, #66)
```

Eventually consistent between the first box and the loop (#36). Each task is its own transaction; a version conflict is
retried (#22); a repeated job finds nothing left to do.

### 12.4 CSV import with retry

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as backend
    participant V as uploads
    participant P as postgres
    participant K as worker
    participant R as redis
    B->>A: POST /imports (file)
    A->>A: check role, size, UTF-8, header (#29, #45)
    A->>V: store file
    rect rgb(225, 240, 255)
    A->>P: Import Pending + outbox row Import Requested
    end
    A-->>B: 202 importId
    K->>P: relay outbox
    K->>R: add import job
    R-->>K: deliver job
    loop until no rows left
        rect rgb(225, 240, 255)
        K->>P: rights and archive check (#34)
        K->>V: read next ~500 rows from saved position
        K->>P: create Tasks for valid rows, record every row once, update counters and position
        end
    end
    K->>P: Import Completed / Completed With Errors, mark outbox row processed
    B->>A: GET /imports/:importId every ~1.5 s until final status
    Note over K,R: Worker crash: the open batch rolls back, BullMQ retries with backoff, work resumes at the saved position. Retries exhausted: Import Failed
```

If storing the import record fails after the file was saved, the file is deleted (#31). Batches create many new tasks
in one transaction (#19). Row records are unique per import and row number, so a repeated batch creates nothing twice.

### 12.5 Server-side rendering of a project page

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as nginx
    participant W as frontend (server)
    participant A as backend
    B->>N: GET /projects/:projectId (cookies)
    N->>W: forward
    W->>W: new QueryClient for this request only
    W->>A: GET /api/v1/projects/:projectId and its tasks (internal URL, forwards auth cookies)
    A-->>W: data, or 401
    W-->>B: HTML + prefetched data (dehydrated)
    B->>B: hydrate into the browser QueryClient, no second fetch
    B->>N: later requests to /api/v1 (cookies, CSRF)
```

A new QueryClient **per request** stops one user's data from reaching another (AC07). On 401 the server skips the
prefetch and the browser refreshes the session itself (P10, decided in F2).

### Transactions and consistency at a glance

| Flow | Transactions | Eventually consistent part |
|---|---|---|
| Log in | 1 (open point above) | — |
| Refresh | 1 | — |
| Change task status | 1 (task + activity) | — |
| Remove member | 1 (project + activity + outbox), then 1 per task | Tasks keep the removed person as assignee until the worker runs |
| Request import | 1 (import + outbox), file stored before it | Processing starts when the worker picks up the job |
| Import batch | 1 per batch (~500 tasks + rows + counters) | Progress seen by polling |
