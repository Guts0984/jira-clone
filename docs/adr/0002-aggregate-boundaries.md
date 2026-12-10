# ADR 0002 — Aggregate boundaries; one aggregate per transaction

**Status:** accepted · 2026-12-10 · decisions #19, #47, #49, #67

## Context
Rules like "exactly one Owner", "allowed transitions" and "no silent overwrite" need a clear owner. The book: an
aggregate is a consistency boundary **and** the transaction boundary; one aggregate instance per transaction; reference
other aggregates by id; keep them small (ch. 6). The assignment: "Task and Project may be separate aggregates; don't load
all tasks into Project" (§5.2).

## Options
1. **Big Project aggregate** with tasks, comments, attachments inside: every rule is local, but each change locks and
   loads the whole project; concurrent edits on different tasks conflict.
2. **One aggregate per table**: tiny, but the member rules (one Owner, Admin limits) would span aggregates.
3. **Boundaries by the consistency test**: "if this data were a moment out of date, could the rule be broken?"

## Decision
Option 3 (`architecture.md` §4):
- **Project with its members** (#49): member rules compare members with each other, so the list must be exact. Few
  members → cheap to load.
- **Task**, **Comment**, **Attachment**: separate. Their rules never look at sibling items.
- **Import**: process manager (ADR 0010). **User**, **Session** in Identity.
- **One aggregate per transaction.** Rules needing two aggregates are handled by a **read** at decision time (assignee
  must be a member), a **policy** later (member removed → unassign, ADR 0010), or one of three **documented exceptions**:

| Exception | Why it's safe |
|---|---|
| Import batch creates ~500 new tasks with the import's counters (#19) | New tasks have no other writer yet |
| Refresh reuse ends all of a User's sessions at once (#47) | Security can't wait; nothing else edits those sessions meaningfully |
| Login creates a Session and resets the email's attempts counter (#67) | The Session is new; the counter isn't an aggregate |

Records of events (activity entries, outbox rows) are written in the same transaction; they're not aggregates.

## Consequences
- + Small transactions, few lock conflicts; a task edit never blocks a comment.
- + Every rule has exactly one place in code, testable without a database.
- − "Member removed → unassign" is eventually consistent (#36); the UI shows "former member" meanwhile.
- − Use cases must read Project for role and archive checks before touching other aggregates (ADR 0003).
