# Ubiquitous language

The words we use in conversation, docs, tests **and code**. Business words only: "table", "row in the database", "DTO",
"token", "queue" are technical and don't belong here. One word = one meaning. If code needs a word that isn't here, add
it here first.

Source: event storming (`docs/event-storming.md`), assignment §4, book ch. 2–3.

---

## 1. Glossary

### Identity

| Term | Meaning | Not called |
|---|---|---|
| **User** | A person with an account. Exists in Identity only; has no roles. | account holder, person (in code) |
| **Email** | How a User is identified. Compared without case or surrounding spaces, so `Ann@x.com` = `ann@x.com`. | login, username |
| **Display name** | Name shown next to a User, given at registration, 1–100 characters (#46, #57). | nickname, full name |
| **Register** | Create a User. | sign up |
| **Log in / Log out** | Start / end a Session. | sign in, sign out |
| **Session** | The period a User stays logged in on one device. Kept alive by refreshing. | token, cookie (technical) |
| **Temporary lock** | After too many failed logins an account can't log in for a while. | ban, block |

### Project Management

| Term | Meaning | Not called |
|---|---|---|
| **Project** | A shared space where members work on tasks. | workspace, board, space |
| **Project details** | A project's name (1–100 characters) and description (up to 5000) (#55, #56). | settings |
| **Archive** | Make a project read-only **for good** (#23). Only the Owner can. | close, freeze, delete |
| **member** (lower case) | A User inside one project, with exactly one role there. Only members can see the project or be assigned. | collaborator, participant, team member |
| **Role** | What a member may do in one project: **Owner**, **Admin**, **Member role**, **Viewer**. Roles belong to the project, never to the User. | permission, rights |
| **Owner** | The one member who created the project. Exactly one per project, can't be removed or change role. | creator, project admin |
| **Admin** | Manages members with the Member role and Viewers; works on tasks; may import. A project role only: there is no system-wide administrator. | moderator, manager |
| **Member role** | The role that works on tasks but doesn't manage people. Say "Member role" to avoid confusion with "member" the person. | contributor, editor, developer |
| **Viewer** | Reads everything in the project, changes nothing. | guest, read-only user |
| **Add / Remove** (a member) | Put a User into / take a member out of a project. Nobody can **leave** on their own (#26). | invite, kick, delete |
| **Task** | A unit of work in one project. | ticket, issue, card, story, item |
| **Title / Description** | Short name (1–150 characters) / longer text (up to 5000). | summary, body |
| **Task status** | Where a task is in its life: **To Do**, **In Progress**, **In Review**, **Done**. Always say *task* status (imports have their own). | state, column, stage |
| **Transition** | Moving a task from one status to another. Only some are allowed (§3.1). | move (OK in UI text), change state |
| **Priority** | **Low**, **Medium**, **High**, **Urgent**. | severity, importance |
| **Assignee** | The member responsible for a task. A task has zero or one. Must be a member of the task's project. | owner (of a task), responsible, worker |
| **Assign / Unassign** | Set / clear the assignee. | delegate, take |
| **Due date** | The day a task should be done. | deadline, ETA |
| **Version** | Which edition of a task (or project) someone was looking at when they changed it. If someone saved a newer edition first, the change is rejected instead of overwriting. | revision, timestamp |
| **Delete** (task, comment, attachment) | Remove from view for everyone. Different from **Archive**, which only applies to projects. | trash, remove |
| **Comment** | A text written on a task, 1–2000 characters (#54). | note, reply, message |
| **Author** | The member who wrote a comment. Only they edit it. | owner (of a comment), creator |
| **Attachment** | A file (PDF, PNG or JPEG, up to 10 MiB) added to a task. | file, upload, document (as a term) |
| **Uploader** | The member who added an attachment. | owner (of a file) |
| **Activity** | The list of everything that happened in a project, in order. Never edited. | audit log, history, log, timeline |
| **Activity entry** | One line of activity: who (**actor**), what (**action**), which item, when. | log record, event (technical) |
| **Actor** | The member (or the System) who caused something. | user (in activity) |

### Imports

| Term | Meaning | Not called |
|---|---|---|
| **Import** | Creating many tasks at once from a CSV file the Requester sends. Runs in the background. | bulk upload, job, batch job |
| **Requester** | The Owner or Admin who started an import. | importer, uploader |
| **Import file** | A UTF-8 CSV file with the header `title,description,priority`, up to 10 MiB and 10 000 rows. | spreadsheet, upload |
| **Row** | One line of the import file, identified by its **row number** (1 = first line after the header). Only used in Imports. | line, record, entry |
| **Batch** | A group of rows (about 500) processed together. | chunk, page |
| **Import status** | **Pending**, **Processing**, **Completed**, **Completed With Errors**, **Failed**. Always say *import* status. | job state |
| **Counters** | **Total**, **Processed**, **Succeeded**, **Failed** rows. | stats, progress numbers |
| **Report** | The list of rows that failed, with row number and reason. | error log |

### Words that are not domain terms

Outbox, queue, job, worker, table, row (outside Imports), token, cookie, DTO, cache, transaction, lock (outside
"temporary lock"). They appear in architecture docs and code internals, never in event, command or error names.

---

## 2. User vs member

| | **User** (Identity) | **member** (Project Management) |
|---|---|---|
| What it is | A person with an account | A User inside one project |
| Has a role? | No | Yes, exactly one per project |
| How many? | One per person | One per person **per project** |
| Can be assigned a task? | No | Yes, in that project only |
| Created by | Register | Add (by an Owner or Admin, using the User's email) |

The same person can be the Owner of project A, a Viewer in project B and not a member of project C. Project C then
behaves as if it doesn't exist for them (#9).

---

## 3. Behaviour scenarios

These become test names later ("Given a task In Review, when a member moves it to In Progress, then …").
"Rejected" always means **nothing changes** and no activity entry is written. Status codes are fixed in D4.

### 3.1 Task status

| Given | When | Then |
|---|---|---|
| a task To Do | a member moves it to In Progress | status In Progress |
| a task In Progress | a member moves it to In Review | status In Review |
| a task In Review | a member moves it to Done | status Done |
| a task In Review | a member moves it back to In Progress | status In Progress (returned) |
| a task Done | a member moves it to To Do | status To Do (reopened) |
| a task To Do | a member moves it to In Review or Done | rejected: transition not allowed |
| a task In Progress | a member moves it to To Do or Done | rejected: transition not allowed |
| a task In Review | a member moves it to To Do | rejected: transition not allowed |
| a task Done | a member moves it to In Progress or In Review | rejected: transition not allowed |
| a task in any status | a member "moves" it to the same status | rejected: transition not allowed (#48) |
| two members looking at the same version | both change it | the first wins; the second is rejected: changed by someone else |
| a deleted task | anyone changes it | rejected: task not found |

### 3.2 Task details

| Given | When | Then |
|---|---|---|
| a project | a member creates a task with a 1–150 character title | task created, status To Do, first version |
| a project | a member creates a task with an empty, blank or 151-character title | rejected: invalid title (#44) |
| a project | a member gives a description of 5001 characters | rejected: description too long |
| a project | a member gives a priority that isn't Low / Medium / High / Urgent | rejected: invalid priority |
| a project | a member creates a task without a priority | priority Medium (#42) |
| a project | a member sets a due date in the past | accepted: the task is simply overdue (#43) |
| a task | a member deletes it | hidden from all lists and details; its activity stays |
| a deleted task | anyone opens it, its comments or its attachments | not found (#32) |

### 3.3 Assignee

| Given | When | Then |
|---|---|---|
| Bob is a member of this project (any role, Viewer included) | a member assigns Bob | Bob is the assignee (#28) |
| Carol is not a member of this project | a member assigns Carol | rejected: assignee must be a member |
| Bob is the assignee | Bob's role changes to Viewer | Bob stays the assignee (#28) |
| Bob is the assignee | Bob is removed from the project | Bob is unassigned **soon after**, not in the same moment (#8, #36) |
| Bob was removed and is still not a member | the follow-up runs | his tasks are unassigned, one by one |
| Bob was removed and then added again | the follow-up runs | his tasks keep him as assignee (#21) |
| Bob was removed and his task was reassigned to Dan | the follow-up runs | the task keeps Dan (#21) |

### 3.4 Roles

| Given | When | Then |
|---|---|---|
| any member, any role | they view the project, tasks, members, comments, attachments, activity | allowed |
| a Viewer | they create, edit, move or delete a task, comment or attach | rejected: role not allowed |
| a member with the Member role | they create, edit, move or delete a task (#27), comment or attach | allowed |
| a member with the Member role | they add, remove or change the role of anyone | rejected: role not allowed |
| an Admin | they request an import | allowed |
| a member with the Member role or a Viewer | they request an import | rejected: role not allowed |
| an Admin | they change project details | allowed (#39) |
| an Admin | they archive the project | rejected: only the Owner archives |
| a User who is not a member | they open the project, or any of its tasks, by its id | not found (#9) |

### 3.5 Membership

| Given | When | Then |
|---|---|---|
| a User | they create a project | they are its Owner and only member |
| a registered email | the Owner adds it as Admin, Member role or Viewer | member added |
| a registered email | an Admin adds it with the Member role or as Viewer | member added |
| a registered email | an Admin adds it as Admin or Owner | rejected: Admin can't grant Admin or Owner |
| an email nobody registered | the Owner or an Admin adds it | rejected: no such user (#33) |
| a User already in the project | someone adds them again | rejected: already a member |
| an Admin | the Owner changes them to the Member role | role changed |
| another Admin | an Admin changes their role or removes them | rejected (#24) |
| the Owner | anyone (the Owner too) changes the Owner's role | rejected: a project always has exactly one Owner (#25) |
| any member | anyone gives them the Owner role | rejected: exactly one Owner; no ownership transfer (#11) |
| the Owner | anyone removes the Owner | rejected: the Owner can't be removed |
| a member with the Member role | an Admin removes them | member removed; their tasks are unassigned soon after (§3.3) |
| any member | they want to leave the project themselves | not possible (#26) |

### 3.6 Archived project

| Given | When | Then |
|---|---|---|
| an active project | the Owner archives it | archived; everyone can still read everything |
| an archived project | anyone changes a task, comment, attachment, member or the project details | rejected: project archived |
| an archived project | anyone requests an import | rejected: project archived |
| an archived project | anyone tries to unarchive it | not possible (#23) |
| an import is running | the project gets archived | before the next batch the import becomes Failed; tasks already imported stay (#34) |

### 3.7 Comments and attachments

| Given | When | Then |
|---|---|---|
| a task | a member (not Viewer) writes a comment | comment added; they are its Author |
| a task | a member writes an empty or blank comment, or one over 2000 characters | rejected: invalid comment (#54) |
| a comment | its Author edits it | comment edited |
| a comment | anyone else edits it | rejected: only the Author edits |
| a comment | the Owner or an Admin deletes it | comment deleted |
| someone else's comment | a member with the Member role deletes it | rejected |
| a task in project A | someone comments on it or attaches to it through project B | rejected: task not found |
| a task | a member attaches a PDF, PNG or JPEG of up to 10 MiB | attachment added; they are its Uploader |
| a task | a member attaches a file over 10 MiB | rejected: file too large |
| a task | a member attaches a file whose content isn't PDF/PNG/JPEG (whatever its name says) | rejected: file type not allowed |
| an attachment | its Uploader, the Owner or an Admin deletes it | attachment deleted |
| someone else's attachment | a member with the Member role deletes it | rejected |
| a User not in the project | they download an attachment by its id | not found |

### 3.8 Activity

| Given | When | Then |
|---|---|---|
| a project | any change succeeds | exactly one activity entry: actor, action, item, project, time |
| a project | a change is rejected | no activity entry |
| a change in progress | its activity entry can't be saved | the whole change is undone |
| an activity entry | anyone tries to edit or delete it | not possible |
| an import | it creates 9 900 tasks | 9 900 entries, each tagged with the import (#30) |

### 3.9 Import

| Given | When | Then |
|---|---|---|
| an Owner or Admin | they send a valid import file | import Pending, then Processing; the Requester sees progress |
| a file over 10 MiB, over 10 000 rows, not UTF-8, or with a different header | they send it | rejected; no import created (#29, #45) |
| a row with a valid title, description and priority | its batch is processed | a task To Do with no assignee is created |
| a row with an empty title, a 151-character title, a too long description or an unknown priority | its batch is processed | row skipped; the report lists its row number and reason |
| a row with an empty priority | its batch is processed | task created with priority Medium (#42) |
| 10 000 rows, 100 of them invalid | the import finishes | Completed With Errors: total 10 000, succeeded 9 900, failed 100; report lists the 100 row numbers |
| all rows valid | the import finishes | Completed |
| an import is Processing | the background process stops and starts again | it continues; no task is created twice; counters stay right |
| a batch already processed | it is processed again (repeated delivery) | nothing changes |
| the Requester lost Owner/Admin | the next batch starts | import Failed with the reason; tasks already imported stay (#34) |
| a temporary failure keeps happening | retries run out | import Failed |
| the import reached a final status | the Requester checks progress | final status shown; the screen stops checking |

### 3.10 Identity

| Given | When | Then |
|---|---|---|
| a User with `ann@example.com` | someone registers ` Ann@Example.com ` | rejected: email already registered |
| a registered User | they log in with the right password | session started |
| a registered User | logins fail too many times in a row, from anywhere | temporary lock; even the right password is refused until it ends (#6) |
| an email nobody registered | logins with it fail too many times | it gets the same temporary lock, so nobody learns whether the email exists (#52) |
| a session that was refreshed | the old refresh is used again | all of that User's sessions end; they must log in again |
| a logged-in User | they log out | session ended; it can't be refreshed |

---

## 4. Decided at D1 review

Proposals that came up while writing the scenarios; accepted 2026-12-09 → `docs/decisions.md` #42–#48 (default
priority Medium, past due dates allowed, titles trimmed, exact CSV header, display name at registration, refresh reuse
ends all sessions, same-status move rejected).
