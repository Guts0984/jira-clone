# ADR 0010 — Eventual consistency through policies

**Status:** accepted · 2026-12-10 · decisions #8, #21, #22, #34, #36, #66

## Context
Two rules span aggregates and can't be in one transaction without breaking ADR 0002:
1. "Removing a member must unassign their tasks **or be rejected** (choose and document)" (§4).
2. A CSV import runs long after the request; rights can be revoked or the project archived meanwhile (§4, "define the
   behaviour").
Book: policies react to events ("when X then Y"); sagas and process managers coordinate long processes; the states
involved are only eventually consistent (ch. 9, 12).

## Options (member removal)
1. **Reject** removal while the member has tasks: simple, but the Owner must reassign everything by hand first.
2. Unassign all tasks **in the removal transaction**: changes many aggregates at once, no task versions, no per-task
   activity.
3. **Remove now, unassign afterwards** through a policy.

## Decision
- **Member removal (#8):** option 3. `MemberRemoved` → outbox → worker policy → *Unassign Task*, one task per
  transaction, as System. Guard (#21): only if the person is still not a member **and** still the assignee. Version
  conflict → re-read and retry (#22). Meanwhile the task shows a "former member" (#36).
- **Import:** the `Import` aggregate is a **process manager**: started explicitly, keeps its own state (status, counters,
  position) and chooses the next step. Before each batch it re-checks the requester's role and the project's archive
  state; if either fails → `FAILED` with the reason; imported tasks stay (#34).
- Both run from the outbox with re-send of lost jobs (#66, ADR 0005).

## Consequences
- + Removing a member is one quick action; history shows each unassignment.
- + Import survives crashes and respects permission changes.
- − A short window where data disagrees (#36), visible in the UI and explained in the API (`isMember: false`).
- − Policies must be idempotent and tested for repeated delivery (W3, W4).
