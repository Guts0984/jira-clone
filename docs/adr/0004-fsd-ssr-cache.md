# ADR 0004 — Frontend: FSD, server rendering and cache

**Status:** accepted · 2026-12-10 · decisions #12; proposal P10 (decided in F2)

## Context
The assignment requires Feature-Sliced Design on Next.js App Router, TanStack Query with server-side prefetch +
hydration, filters that survive a reload, and no cache shared between users (AC07). Its sample names layers `app` and
`views`.

## Options
- **Layer names:** the assignment's `app`/`views` vs the official FSD Next.js guide's `_app`/`_pages`.
- **Data on the server:** fetch in Server Components and pass props vs prefetch into a per-request QueryClient and
  hydrate.
- **Global state:** Zustand vs URL + TanStack Query.

## Decision
- **`src/_app`, `src/_pages`** (#12): the official guide renames both FSD layers, so Next's own `app/` routing folder
  stays at the root with thin re-exports. Imports go only downward; slices public via `index.ts` (`index.server.ts`
  for server-only code). Map: `architecture.md` §11.
- **Few features:** a block leaves its page only when a second place needs it (FSD: "not everything needs to be a
  feature"): 3 features, 1 widget.
- **Server rendering:** each request creates its **own** QueryClient, prefetches with the server API client (internal
  URL, forwards only auth cookies), dehydrates into `<HydrationBoundary>`. Never a module-level QueryClient on the
  server (it would leak one user's data to another).
- **State:** server data in TanStack Query; filters, sort, page in the **URL**; forms in React Hook Form + Zod.
  **No Zustand**: no global UI state needs it.
- **Optimistic status change** (AC08) and drag-and-drop use one mutation; 409 → roll back + "changed by someone else".
- **Expired access during server rendering** (P10, to decide in F2): skip the prefetch, the browser refreshes.

## Consequences
- + First paint has data; reload keeps filters.
- + Steiger + lint can check the layer rules (AC14). *Revised in F1 (#90): Steiger and index files removed; layer rules kept by review.*
- − `_app`/`_pages` differ from the assignment's sample; this ADR is the justification.
- − Server-only code must stay out of `index.ts`, or it leaks into client bundles.
