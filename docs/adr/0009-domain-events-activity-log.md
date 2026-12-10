# ADR 0009 — Domain events feed the activity log; event sourcing considered

**Status:** accepted · 2026-12-10 · decisions #17, #30

## Context
The assignment: activity with actor, action, entity, project, time; no secrets; immutable; status change and audit
atomic (AC05); "the audit log must not depend on unreliable fire-and-forget events"; event sourcing optional. The book
(ch. 7): a log row inserted by hand is consistent but **easy to forget** and its schema decays; triggers know *what*
changed but not *why*.

## Options
1. Each use case inserts an activity row by hand.
2. Database triggers on business tables.
3. **Aggregates record domain events; the persistence layer writes them to `activity_logs` in the same transaction.**
4. Full **event sourcing**: events are the source of truth, state is projected.

## Decision
Option 3. Aggregates record past-tense events in the ubiquitous language (`TaskStatusChanged{from,to}` …); the
repository's save writes each event as an activity row (+ public ones to the outbox) inside the unit of work. Activity
is append-only: no API to change it, and a trigger rejects UPDATE/DELETE. Imported tasks get one entry each, tagged with
the import (#30).

**Why not event sourcing (option 4):** steep learning curve, event schema versioning, and lists/search would need
projections (CQRS). The assignment doesn't require it, and the audit we need is covered by option 3.

## Consequences
- + Can't be forgotten: no event → no change to save; the *why* is the event name.
- + Atomic with the change (AC05).
- − Events must carry everything activity needs (actor, project, entity, details) and never secrets.
- − 10 000-row imports create 10 000 entries; the activity view groups them by import.
