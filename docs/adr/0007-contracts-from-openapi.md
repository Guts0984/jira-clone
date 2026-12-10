# ADR 0007 — API contracts generated from OpenAPI

**Status:** accepted · 2026-12-10 · decision #13

## Context
The frontend must not import backend code (§3) but needs exact request/response types. The book: an open-host service
exposes a **published language**, decoupled from the internal model (ch. 4, 9).

## Options
1. Hand-written shared TypeScript types: drift silently from what the API really returns.
2. Shared Zod schemas used by both sides: couples the frontend to backend validation code.
3. **Generate types from the backend's OpenAPI document.**

## Decision
Option 3. Controllers and DTOs carry `@nestjs/swagger` metadata; a script builds the OpenAPI JSON **without** serving it
(Swagger UI only outside production; NestJS serves it to anyone otherwise). `packages/contracts` is generated from that
file. ~~CI regenerates and fails if the committed contracts differ.~~ *Revised in B1 (#76): `pnpm contracts:check` runs locally; CI is lint-only (#75).* `docs/api.md` is the human-readable draft; the
generated document is the source of truth once B1 exists.

## Consequences
- + The DTOs are the published language: renaming a domain field doesn't change the API unless a DTO changes.
- + Type errors in the frontend show API changes at build time.
- − Every DTO needs correct OpenAPI metadata, or the generated types are wrong.
