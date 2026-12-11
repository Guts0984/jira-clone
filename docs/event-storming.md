# Event storming (written) — D0

Draft by Claude, **corrected by the author**. Method: Khononov, *Learning DDD*, ch. 12 (ten steps). Input: assignment §4.
The value is the shared language and the open questions, not the pictures.

Choices made before drafting (author, 2026-12-09): one *Task Status Changed* event (not one per transition, #38);
Identity in the big picture only; rules the assignment leaves open are **pain points**, decided in D1.

Actors: **Visitor** (not logged in) · **User** (logged in) · project roles **Owner / Admin / Member / Viewer** ·
**System** (policies, scheduled jobs).

---

## 1. Domain events (steps 1–2)

Past tense, business facts only. Listed in happy-path order; *(alt)* = alternative path.

| Phase | Events |
|---|---|
| Joining (Identity) | User Registered → Session Started → Session Refreshed → Session Ended · *(alt)* Login Failed → Account Temporarily Locked · *(alt)* Refresh Reuse Detected → All Sessions Revoked |
| Setting up a project | Project Created (creator becomes Owner) → Member Added → Member Role Changed → Project Details Changed |
| Working on tasks | Task Created → Task Assigned → Task Status Changed (×n) → Comment Added / Edited / Deleted → Attachment Uploaded / Deleted → Task Details Changed → Task Unassigned → Task Deleted |
| Bulk import | Import Requested → Import Started → Import Batch Processed (×n, creates Task Created ×rows) → Import Completed · *(alt)* Import Completed With Errors · *(alt)* Import Failed |
| Closing | Member Removed → Task Unassigned (each of their tasks) → Project Archived |

Not events: viewing, downloading, polling progress (nothing changes). Activity entries are not events either: the
**activity** is a read model built from all the events above (decision #17).

Task status (§4): To Do → In Progress → In Review → Done, plus returns In Review → In Progress and Done → To Do.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> TODO
    TODO --> IN_PROGRESS
    IN_PROGRESS --> IN_REVIEW
    IN_REVIEW --> DONE
    IN_REVIEW --> IN_PROGRESS
    DONE --> TODO
```

### Rejected commands (nothing changes, no event)

| Area | Rejected when … |
|---|---|
| Any | actor is not a member (project looks absent, #9) · actor's role not allowed · project archived |
| Task | transition not in the diagram · version is stale (someone changed it first) · assignee not a member of this project · title not 1–150 chars, description over 5000 |
| Membership | email not registered · already a member · Admin touches the Owner or grants Owner/Admin · anyone removes the Owner · non-Owner archives |
| Comment / file | Member edits/deletes someone else's · file over 10 MiB or not PDF/PNG/JPEG · task belongs to another project |
| Import | file over 10 MiB / over 10 000 rows / wrong header / not UTF-8 (PP11) |
| Identity | email already registered (ignoring case and spaces) |

Exception: *Login Failed* **is** an event, because failures count toward a temporary lock (decision #6).

---

## 2. Pain points (step 3)

All open pain points were decided at D0 review (2026-12-09, suggested answers accepted → decisions #21–#33). Each becomes a
Given/When/Then scenario in D1. PP13 and PP16 accepted as decisions #34 and #35 (were P7 and P9).

| # | Question | Status | Answer |
|---|---|---|---|
| PP1 | Removed member's tasks? | Decided #8 | Unassigned **eventually** by a policy; briefly the task still shows them. |
| PP2 | Member removed, then re-added before the policy runs? | Decided #21 | Policy unassigns only if the person is **still not a member** and **still the assignee**. |
| PP3 | Policy hits a task someone is editing right now? | Decided #22 | Re-read and retry on version conflict; never overwrite a newer assignee. |
| PP4 | Can an archived project be unarchived? | Decided #23 | **No**, archiving is final (§4 lists only archive). |
| PP5 | Can an Admin change/remove **another Admin**? | Decided #24 | **No**, Admin manages Members and Viewers only. |
| PP6 | Can the Owner change their own role? | Decided #25 | **No**, a project always has exactly one Owner; transfer is out of scope (#11). |
| PP7 | Can a member leave on their own? | Decided #26 | **No**, not in §4. |
| PP8 | Who may delete a task? | Decided #27 | Same as edit: Owner, Admin, Member. |
| PP9 | Can a Viewer be the assignee? | Decided #28 | **Yes**, any project member (literal §4); a role change to Viewer keeps assignments. |
| PP10 | Import saved but never handed to the worker? | Decided #10 | Transactional outbox; delivered at least once. |
| PP11 | Bad file: rejected at request, or accepted then *Import Failed*? | Decided #29 | Size/type/header/encoding rejected at request; row errors reported during processing. |
| PP12 | Activity for 10 000 imported tasks? | Decided #30 | One *Task Created* entry per task, tagged with the import; the view groups them. |
| PP13 | Rights revoked or project archived during an import? | Decided #34 | Checked before each batch → *Import Failed*; imported tasks stay. |
| PP14 | File stored but its details not saved (orphan file)? | Decided #31 | Remove the file on failure + orphan cleanup (manual since #96, W6 cut). |
| PP15 | Comments/files of a deleted task? | Decided #32 | Hidden together with the task; no separate events. |
| PP16 | Change made while the actor is being removed? | Decided #35 | Read lock on the actor's membership during the change. |
| PP17 | "Add member by email" reveals whether an email is registered. | Decided #33 | Accept: only Owner/Admin can try. Log in still reveals nothing; register does (#63). |
| PP18 | Login attacked from many places at once? | Decided #6 | Per-account temporary lock. |

---

## 3. Pivotal events (step 4)

| Event | Phase change → boundary hint |
|---|---|
| User Registered | A person exists but belongs to no project → end of Identity |
| Member Added | *User* becomes *Member* with a role → Identity language turns into Project Management language |
| Project Created | Work can start → main Project Management story |
| Import Requested / Import Completed, Failed | Hand-off to a background process with its own words (row, batch, report) and back → Imports |
| Member Removed | Triggers follow-up work on other tasks → first policy |
| Project Archived | Every command in the project now rejected |

---

## 4. Process level (steps 5–9)

Each row reads: the **actor** looks at a **read model**, issues a **command**, the **aggregate** checks the rules and
emits the **events**.

**External systems: none.** No outside business system takes part. Postgres, Redis/BullMQ, the file volume and Nginx are
our own technical infrastructure (adapters in D2), not external systems.

### A. Task lifecycle

| Command | Actor | Looks at | Aggregate | Events | Rules |
|---|---|---|---|---|---|
| Create Task | Owner, Admin, Member | Task board | Task | Task Created (To Do) | title 1–150, description ≤ 5000, priority Low/Medium/High/Urgent |
| Change Task Details | Owner, Admin, Member | Task details | Task | Task Details Changed | same rules; version must match |
| Change Task Status | Owner, Admin, Member | Task board / details | Task | Task Status Changed | allowed transition; version must match; atomic with its activity entry |
| Assign / Unassign Task | Owner, Admin, Member | Members list | Task | Task Assigned / Unassigned | assignee is a member of **this** project (read from Project, PP9) |
| Delete Task | Owner, Admin, Member (PP8) | Task details | Task | Task Deleted | soft delete |
| Add Comment | Owner, Admin, Member | Task details | Comment | Comment Added | task in this project |
| Edit Comment | Author | Task details | Comment | Comment Edited | author only |
| Delete Comment | Author, Owner, Admin | Task details | Comment | Comment Deleted | author, or Owner/Admin |
| Upload Attachment | Owner, Admin, Member | Task details | Attachment | Attachment Uploaded | ≤ 10 MiB, PDF/PNG/JPEG by content |
| Delete Attachment | Uploader, Owner, Admin | Task details | Attachment | Attachment Deleted | uploader, or Owner/Admin |

All of them: rejected for a Viewer, a non-member, or an archived project.

### B. Membership management

| Command | Actor | Looks at | Aggregate | Events | Rules |
|---|---|---|---|---|---|
| Create Project | any User | My projects | Project | Project Created | creator becomes the only Owner |
| Change Project Details | Owner, Admin (#39) | Project overview | Project | Project Details Changed | — |
| Archive Project | Owner | Project overview | Project | Project Archived | final (PP4) |
| Add Member | Owner, Admin | Members list | Project | Member Added | registered email; not already a member; Admin adds only Member/Viewer |
| Change Member Role | Owner, Admin | Members list | Project | Member Role Changed | exactly one Owner; Admin can't touch Owner/Admin (PP5, PP6) |
| Remove Member | Owner, Admin | Members list | Project | Member Removed | Owner can't be removed (PP5) |

Members live **inside** Project: "exactly one Owner" and "Admin can't grant Admin" must be checked against the current
member list at the moment of change (book ch. 6, #49).

### C. CSV import

| Command | Actor | Looks at | Aggregate | Events | Rules |
|---|---|---|---|---|---|
| Request Import | Owner, Admin | Import progress | Import | Import Requested (Pending) | UTF-8, header `title,description,priority`, ≤ 10 MiB, ≤ 10 000 rows |
| Start Import | System | — | Import | Import Started (Processing) | only from Pending; repeating changes nothing |
| Process Next Batch | System | — | Import + new Tasks (#19) | Task Created ×valid rows, Import Batch Processed | bad rows skipped and reported by row number; each row counted **once**, even after a crash |
| Finish Import | System | — | Import | Import Completed / Completed With Errors | no rows left |
| Fail Import | System | — | Import | Import Failed | rights lost / project archived (PP13) or retries exhausted |

Import is a **process manager** (ch. 9): started explicitly by a person, has its own state (status, counters, position)
and decides the next step. States: Pending → Processing → Completed | Completed With Errors | Failed.

### Policies

```
when Member Removed          → Unassign Task, for each task still assigned to them   (System, PP2/PP3)
when Import Requested        → Start Import                                          (System, via outbox #10)
when Import Batch Processed  → Process Next Batch, or Finish Import if no rows left  (System)
before each batch            → Fail Import if requester lost Owner/Admin or project archived (#34)
when Refresh Reuse Detected  → Revoke All Sessions of the user                       (Identity)
```

### Read models (step 7)

My projects · Project overview (incl. my role) · Members list with roles · Task board / list (filters, search, sort,
pages) · Task details (with comments and attachments) · Project activity (who, what, which item, when; never edited) ·
Import progress and report (Owner/Admin poll until a final state) · Current user.

---

## 5. Bounded-context candidates (step 10)

```mermaid
flowchart LR
    subgraph Identity
        User
        Session
    end
    subgraph PM[Project Management]
        Project[Project + members]
        Task
        Comment
        Attachment
    end
    subgraph Imports
        Import
    end
    User -- becomes a Member --> Project
    Import -- creates --> Task
    Project -- Member Removed policy --> Task
```

**Matches decision #18.** Observations for the D-stage review:
1. Identity separates cleanly. Project Management only needs "find a user by email" and "display name" (supports #51).
2. Imports has its own words and lifecycle, **but** its only output is PM tasks and its rules are PM roles and archive.
   That is the book's argument to start **wide** (Imports as a PM module, ch. 10). Kept separate (#37).
3. Comments and attachments belong in PM (same roles, same archive rule, no language of their own).
4. Activity is a read model, not a context or aggregate.

---

## 6. What we learned

**Language for D1:**
- **User** (Identity) ≠ **Member** (a user inside one project, with a role). Only Members get tasks.
- "Member" is also a role name → say "member" for the person and "**Member role**" for the role.
- Comment **Author** and file **Uploader**, not "owner" (clashes with the Owner role).
- **Archive** (project, final) ≠ **Delete** (task/comment/file).
- **Task Status** ≠ **Import Status**: different lifecycles, always qualify.
- **Row, Batch, Report** exist only in Imports. "Token" and "cookie" are technical, not glossary words.
- **Activity** chosen; "audit log" and "history" rejected as synonyms. "Admin" is only a project role.

**Questions (decided at D0 review, 2026-12-09):**
- Q1. A task may briefly show a removed member until the policy runs → **accepted** (#36).
- Q2. Imports → **separate context**, as #18 (#37).
- Q3. One *Task Status Changed* event → **kept** (#38).
- Q4. Activity per imported task → **one entry per task** (#30).
- Q5. Admin may change project name/description → **yes** (#39).

---

## 7. Coverage of assignment §4

| §4 rule | Where |
|---|---|
| Register, log in/out, refresh, current user; unique email | §1 Identity events, rejected commands |
| Hashing, tokens, cookies, CSRF, per-IP limit, no secrets in logs | Technical (generic) → B3, B4, I4, B1. Shows up only as Refresh Reuse Detected and PP18 |
| Projects: create, view, edit, archive; archived = read-only | §4B; pivotal events; PP4 |
| Members: list, add by email, change role, remove; roles per project | §4B; PP5–PP7, PP17 |
| Role table (view / tasks / comments & files / members / archive / import) | Actor column in §4 tables |
| Admin limits; Owner can't be removed | §4B rules; rejected commands |
| Outsider gets nothing even with a known id | Rejected commands "Any" (#9) |
| Task fields, lengths, priorities, soft delete, list/filter/sort | §4A; read models |
| Status transitions, others rejected | State diagram; rejected commands |
| Assignee must be a project member | §4A; PP9 |
| Removing a member: unassign or reject | Policies; PP1–PP3 (#8) |
| Version check, no silent overwrite; status + activity atomic | §4A rules |
| Comments and attachments rules | §4A; rejected commands |
| Storage keys, no public uploads, compensation, orphans | Technical → B12, W6; PP14 |
| Activity: actor, action, item, project, time; immutable | Read models |
| CSV format and limits; bad rows reported; valid as To Do | §4C; PP11 |
| Async batches, progress polling, states, counters, report | §4C; policies; read models |
| Retries without duplicates; worker stop and resume | §4C "counted once" |
| DB + queue can't commit together | PP10 (#10) |
| Rights at request; revoked / archived during import | §4C; PP13 (#34) |
