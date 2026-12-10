# ADR 0008 — Business-logic pattern per module

**Status:** accepted · 2026-12-10 · decisions #16, #41

## Context
The book's decision tree (ch. 10): complex logic → domain model + ports & adapters; simple CRUD → transaction script or
active record. Our core subdomains (task workflow, membership & access) need a domain model; supporting/generic ones
would not. The assignment requires the DDD + hexagonal structure **in every module** (§5.2).

## Options
1. Pattern per module as the book suggests (mixed structures).
2. **Same structure everywhere** (domain model + ports & adapters), as the assignment requires.

## Decision
Option 2 (#16). Where it's more than the book would use, we say so:

| Module | Subdomain type | Book would pick | We use | Could be removed at the defence |
|---|---|---|---|---|
| projects, tasks | core | domain model | domain model | — |
| imports | supporting | domain model (state machine) or simpler | domain model (process manager) | — |
| comments, attachments | supporting | transaction script | small domain model | aggregate classes, mappers |
| activity | supporting | read model | query side only | — |
| users, sessions | generic | active record / transaction script | small domain model | value objects beyond Email, mappers |

## Consequences
- + One shape to learn; any module can be explained the same way.
- + Testing pyramid works everywhere (ch. 10).
- − More files than needed in comments/attachments/identity; the table above is the honest answer to "which
  abstractions could be removed?"
