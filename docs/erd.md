# Database design (ERD) — D3

PostgreSQL (current docs: 19). Words from `docs/ubiquitous-language.md`; aggregates from `docs/architecture.md` §4.
Conventions for every table:
- **ids** are `uuid` (version 7, time-ordered), created by the application, so the domain knows an id before saving.
- **Times** are `timestamptz`; a due date is a plain `date`.
- **Fixed value lists** (status, role, priority …) are `text` + `CHECK`, not PostgreSQL enum types: enum values can't be
  removed later without re-creating the type, which makes `down` migrations hard (PostgreSQL docs, enum types).
- **Every aggregate's main table has `version int`**, starting at 1. A save is `UPDATE … SET …, version = version + 1
  WHERE id = $1 AND version = $2`; 0 rows → "changed by someone else" (#35).
- **Text limits** are `CHECK`s that repeat the domain rules, so bad data can't get in even by mistake.

---

## 1. Diagram

Relationships only; columns are in §3. `login_throttle` and `outbox_messages` stand alone (no foreign keys, §4).

```mermaid
erDiagram
    users ||--o{ refresh_sessions : "has"
    users ||--o{ project_members : "is member"
    projects ||--|{ project_members : "has"
    projects ||--o{ tasks : "contains"
    users |o--o{ tasks : "assignee of"
    tasks ||--o{ comments : "has"
    users ||--o{ comments : "author of"
    tasks ||--o{ attachments : "has"
    users ||--o{ attachments : "uploader of"
    projects ||--o{ activity_logs : "has"
    users |o--o{ activity_logs : "actor of"
    projects ||--o{ imports : "has"
    users ||--o{ imports : "requester of"
    imports ||--o{ import_rows : "has"
    import_rows |o--o| tasks : "created"
    imports |o--o{ tasks : "imported"
    login_throttle
    outbox_messages
```

---

## 2. Tables ↔ aggregates

| Aggregate (`architecture.md` §4) | Tables | `version` lives on |
|---|---|---|
| User | `users` | `users` |
| Session | `refresh_sessions` | `refresh_sessions` |
| — (counter per email, #52) | `login_throttle` | none: only changed by single atomic statements |
| Project (with members, #49) | `projects` + `project_members` | `projects`: any member change bumps the project's version |
| Task | `tasks` | `tasks` |
| Comment | `comments` | `comments` |
| Attachment | `attachments` (+ file on the uploads volume) | `attachments` |
| Import | `imports` + `import_rows` | `imports` |
| — (records of events, not aggregates) | `activity_logs`, `outbox_messages` | none: never updated (activity) / only marked sent and processed (outbox) |

---

## 3. Tables

`PK` primary key · `FK` foreign key · `UQ` unique · `NN` not null. `created_at` / `updated_at` (`timestamptz NN`) exist on
every table unless the table says otherwise; they're left out below.

### Identity

**`users`**
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK |
| email | text | NN, UQ. Stored normalised (trimmed, lower-case), so the unique index is the "email already registered" rule |
| display_name | text | NN, 1–100 characters, trimmed (#46, #57) |
| password_hash | text | NN. Argon2id hash, never the password |
| version | int | NN |

**`login_throttle`** (#52): failed logins counted **per email**, whether or not a User has it, so the lock doesn't reveal
which emails exist.
| Column | Type | Rules |
|---|---|---|
| email | text | PK, normalised. **No FK** to users, on purpose |
| failed_count | int | NN, ≥ 0 |
| window_started_at | timestamptz | when the current count started |
| locked_until | timestamptz | null = not locked |

**`refresh_sessions`**
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | NN, FK users |
| refresh_hash | text | NN, UQ. Hash of the refresh secret; the secret itself is never stored |
| expires_at | timestamptz | NN |
| ended_at | timestamptz | null = active |
| end_reason | text | `LOGGED_OUT` / `ROTATED` / `REUSE_DETECTED`; set together with `ended_at` |
| replaced_by_id | uuid | FK refresh_sessions; the session that replaced it on refresh |
| version | int | NN |

### Project Management

**`projects`**
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK |
| name | text | NN, 1–100 characters, trimmed (#55) |
| description | text | NN, default `''`, ≤ 5000 (#56) |
| archived_at | timestamptz | null = active. Set once, never cleared (#23) |
| version | int | NN |

There is **no `owner_id`**: the Owner is the member with role `OWNER` (#49). Two places for the same fact could disagree.

**`project_members`**
| Column | Type | Rules |
|---|---|---|
| project_id | uuid | PK (with user_id), FK projects |
| user_id | uuid | PK (with project_id), FK users. The PK is the assignment's `unique(project_id, user_id)` |
| role | text | NN, `OWNER` / `ADMIN` / `MEMBER` / `VIEWER` |
| joined_at | timestamptz | NN |

Partial unique index `ON project_members (project_id) WHERE role = 'OWNER'`: **at most one** Owner per project. "At least
one" (the Owner can't be removed or demoted, #25) is guarded by the Project aggregate; a plain constraint can't express
it. Removing a member deletes the row; activity keeps the history.

**`tasks`**
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK; also `UQ (id, project_id)` so comments and attachments can point at "this task **in this project**" |
| project_id | uuid | NN, FK projects |
| title | text | NN, trimmed, 1–150 (#44) |
| description | text | NN, default `''`, ≤ 5000 |
| status | text | NN, `TODO` / `IN_PROGRESS` / `IN_REVIEW` / `DONE`, default `TODO` |
| priority | text | NN, `LOW` / `MEDIUM` / `HIGH` / `URGENT`, default `MEDIUM` (#42) |
| assignee_id | uuid | FK users; null = unassigned. Membership is checked by the application (§6) |
| due_date | date | may be in the past (#43) |
| import_id | uuid | FK imports; set when the task came from an import (#30) |
| version | int | NN |
| deleted_at | timestamptz | null = visible. **Soft delete**: a deleted task is hidden but kept, so activity, comments and import rows still point at something |

**`comments`**
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK |
| project_id, task_id | uuid | NN. **One FK on both** → `tasks (project_id, id)`: a comment can't sit on a task of another project |
| author_id | uuid | NN, FK users |
| body | text | NN, 1–2000 characters, not only spaces (#54) |
| version | int | NN |

Deleting a comment deletes the row (soft delete is only required for tasks). "Edited" = `updated_at > created_at`.

**`attachments`**
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK |
| project_id, task_id | uuid | NN, one FK → `tasks (project_id, id)` (as comments) |
| uploader_id | uuid | NN, FK users |
| file_name | text | NN, 1–255. The name the Uploader gave; **only displayed**, never used as a path (#58) |
| content_type | text | NN, `application/pdf` / `image/png` / `image/jpeg`, detected from the content |
| size_bytes | int | NN, 1 – 10 485 760 (10 MiB) |
| storage_key | text | NN, UQ. Random; the only name used on disk (no path traversal) |
| version | int | NN |

Deleting an attachment deletes the row, then the file. If deleting the file fails, the orphan cleanup removes it later (#31).

**`activity_logs`**: one row per domain event, written in the same transaction as the change (#17).
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK |
| project_id | uuid | NN, FK projects |
| actor_id | uuid | FK users; **null = System** (e.g. the unassign policy) |
| action | text | NN, the event name (`TaskStatusChanged`, `MemberRemoved` …) |
| entity_type | text | NN, `Project` / `Member` / `Task` / `Comment` / `Attachment` / `Import` |
| entity_id | uuid | NN. **No FK** on purpose: the history outlives deleted comments and attachments |
| occurred_at | timestamptz | NN |
| metadata | jsonb | NN, default `{}`. Event details such as `{from, to}` or `importId`. Never secrets, passwords, cookies |

No `updated_at`, no `version`. **Immutable:** a trigger rejects every `UPDATE` and `DELETE` on this table, and the API
has no way to change activity. Identity events (log in, refresh) aren't project activity and aren't stored here.

### Imports

**`imports`**
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK |
| project_id | uuid | NN, FK projects |
| requester_id | uuid | NN, FK users |
| status | text | NN, `PENDING` / `PROCESSING` / `COMPLETED` / `COMPLETED_WITH_ERRORS` / `FAILED` |
| file_name | text | NN, displayed only |
| storage_key | text | NN, UQ |
| total_rows | int | NN, 1–10 000 (counted when requested, #29) |
| processed, succeeded, failed | int | NN, ≥ 0, **`processed = succeeded + failed ≤ total_rows`** |
| next_row_number | int | NN, default 1. Where to continue after a crash |
| failure_reason | text | set only when `FAILED` |
| started_at, finished_at | timestamptz | |
| version | int | NN |

**`import_rows`**: one row per processed CSV row, written in the same transaction as the tasks it creates.
| Column | Type | Rules |
|---|---|---|
| import_id | uuid | PK (with row_number), FK imports |
| row_number | int | PK, ≥ 1. The PK is the assignment's `unique(import_id, row_number)`: a repeated batch can't count a row twice |
| outcome | text | NN, `SUCCEEDED` / `FAILED` |
| task_id | uuid | FK tasks; set **only** when `SUCCEEDED` (CHECK) |
| error | text | set **only** when `FAILED`; the reason shown in the report |

### Delivery

**`outbox_messages`**: written in the same transaction as the change; the worker sends them to BullMQ (#10, #50).
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK; also the job id, so a re-sent message is recognised |
| type | text | NN, `MemberRemoved` / `ImportRequested` |
| payload | jsonb | NN, ids only (no personal data) |
| occurred_at | timestamptz | NN |
| published_at | timestamptz | null = not handed to BullMQ yet |
| processed_at | timestamptz | null = the job's work isn't finished. Set by the consumer at the end; rows sent but not processed after a few minutes are re-sent (#66) |
| attempts | int | NN, default 0 |
| last_error | text | |

No `updated_at`. Processed rows older than 7 days are removed by the maintenance job (W6).

---

## 4. What happens on delete

Rule of thumb: **nothing in the application hard-deletes users, projects, tasks or imports** (projects are archived, tasks
soft-deleted, users never deleted). So their foreign keys use **`RESTRICT`**: a bug or a manual delete fails loudly
instead of wiping data. `RESTRICT` rather than the default `NO ACTION` because we never need the check deferred to commit
(PostgreSQL docs: the only difference is deferral). **`CASCADE`** only inside one aggregate.

| Foreign key | On delete | Why |
|---|---|---|
| project_members.project_id → projects | **CASCADE** | Members are part of the Project aggregate |
| import_rows.import_id → imports | **CASCADE** | Rows are part of the Import aggregate |
| refresh_sessions.replaced_by_id → refresh_sessions | SET NULL | Old sessions may be cleaned up later; the chain just ends |
| every FK → users (sessions, members, assignee, author, uploader, actor, requester) | RESTRICT | Users are never deleted; removing one would rewrite history |
| tasks, activity_logs, imports → projects | RESTRICT | Projects are archived, never deleted |
| comments, attachments → tasks; import_rows.task_id → tasks | RESTRICT | Tasks are soft-deleted, never removed |
| tasks.import_id → imports | RESTRICT | Imports are kept as a record |
| activity_logs.entity_id | no FK | History must survive deleted comments/attachments |
| login_throttle.email | no FK | Must also count emails nobody registered (#52) |

---

## 5. Indexes (each tied to a query)

PostgreSQL creates indexes for primary keys and unique constraints, **not** for foreign keys (PostgreSQL docs,
constraints). We add FK indexes only where a query uses them. Partial indexes use `WHERE deleted_at IS NULL`; the query
must contain the same condition **literally**, not as a parameter, or the planner can't use the index (PostgreSQL docs,
partial indexes). B10 checks the task-list ones with `EXPLAIN ANALYZE` on 10 000+ tasks.

| Query | Index |
|---|---|
| Task list, newest first (default sort; `id` breaks ties) | `tasks (project_id, created_at DESC, id DESC) WHERE deleted_at IS NULL` |
| Task list / board filtered by status | `tasks (project_id, status, created_at DESC, id DESC) WHERE deleted_at IS NULL` |
| Tasks of one assignee ("my tasks" filter, unassign policy) | `tasks (project_id, assignee_id) WHERE deleted_at IS NULL AND assignee_id IS NOT NULL` |
| Search "contains text" in title or description (#53) | `GIN (title gin_trgm_ops)` and `GIN (description gin_trgm_ops)`, both `WHERE deleted_at IS NULL` (extension `pg_trgm`) |
| Other sorts/filters (priority, due date, title) | none yet; added only if B10 shows a slow plan |
| Membership check for every request (`FOR SHARE`) | PK `project_members (project_id, user_id)` |
| "My projects" | `project_members (user_id)` |
| One Owner per project | partial unique `project_members (project_id) WHERE role = 'OWNER'` |
| Comments of a task, oldest first | `comments (task_id, created_at, id)` |
| Attachments of a task | `attachments (task_id, created_at, id)` |
| Activity of a project, newest first | `activity_logs (project_id, occurred_at DESC, id DESC)` |
| Outbox polling (`FOR UPDATE SKIP LOCKED`) | `outbox_messages (occurred_at, id) WHERE published_at IS NULL` |
| Re-send jobs that were lost (#66) | `outbox_messages (published_at) WHERE processed_at IS NULL AND published_at IS NOT NULL` |
| Import progress / report | PK `imports (id)`; PK `import_rows (import_id, row_number)` (report filters `outcome = 'FAILED'`, at most 10 000 rows) |
| Log in by email / throttle lookup | UQ `users (email)`; PK `login_throttle (email)` |
| Refresh | UQ `refresh_sessions (refresh_hash)` |
| End all sessions of a User (#47) | `refresh_sessions (user_id) WHERE ended_at IS NULL` |

Search is a `contains` match, so a very short search text (1–2 letters) gives the trigram index little to work with and
may fall back to a scan. Acceptable at our size; B10 measures it.

---

## 6. Assignee must be a member: why no database safety net

The tempting net: a foreign key from `tasks (project_id, assignee_id)` to `project_members (project_id, user_id)`.
Every option breaks a decision:

| Option | What it would do | Why not |
|---|---|---|
| `ON DELETE RESTRICT` / `NO ACTION` | Removing a member fails while they have tasks | Contradicts #8 (remove now, unassign afterwards) |
| `ON DELETE SET NULL (assignee_id)` | Unassigns all their tasks inside the removal transaction | Changes many Task aggregates in one transaction, with **no** *Task Unassigned* events or activity entries (#8, #17); bypasses task versions |
| Trigger | Same as SET NULL | Same problems, and hidden logic |

So the rule is guarded by the application, without gaps:
1. **Assigning**: the use case reads the assignee's membership `FOR SHARE` in the same transaction (*AssigneeEligibility*).
   A concurrent removal waits for it, or the assign sees the member gone and is rejected (#35).
2. **Removing**: the *Member Removed* policy unassigns every remaining task afterwards (#8, #21, #22).
3. Between 2's two steps a task can briefly show a former member (#36); the UI treats an assignee who isn't in the
   members list as "former member".

---

## 7. Decided at D3 review

Length limits the assignment doesn't give, accepted 2026-12-09 → `docs/decisions.md` #55–#58 (project name 1–100,
project description ≤ 5000, display name 1–100, attachment file name ≤ 255).
