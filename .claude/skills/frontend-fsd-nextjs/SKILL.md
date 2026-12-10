---
name: frontend-fsd-nextjs
description: Use for any code in apps/web — Feature-Sliced Design per the official docs adapted to Next.js App Router, TanStack Query SSR hydration, RHF + Zod, shadcn/ui, auth via cookies.
---

# Frontend: FSD on Next.js App Router

Theory and citations: `references/fsd.md`, `references/nextjs.md`, `references/tanstack-query.md`.
Re-fetch the docs listed in the subpart's "Read first" — FSD and Next.js both change.

## Structure (official FSD Next.js guide — decision #12)

```
apps/web/
  app/                         # Next.js routing ONLY: page.tsx/layout.tsx/route.ts re-export from src
    (auth)/login/page.tsx      → export { LoginPage as default } from '@/_pages/login'
    (dashboard)/projects/[projectId]/page.tsx
    layout.tsx
  proxy.ts                     # Next.js ≥16 (was middleware.ts); optimistic redirect only, never the real auth check
  src/
    _app/                      # FSD app layer: providers (QueryClientProvider), global styles, api-routes
    _pages/                    # FSD pages layer: one slice per screen (login+register may share a slice)
    widgets/                   # big reusable blocks (project-sidebar, task-board) — only if reused or page has several big blocks
    features/                  # user interactions reused across pages (change-task-status, create-task, import-tasks …)
    entities/                  # task, project, user, member, comment, attachment, activity, import
    shared/                    # api (client + generated contracts), ui (shadcn), lib/<topic>, config, routes
```

## Rules

1. **Imports only go down**: `_app → _pages → widgets → features → entities → shared`. Skipping layers is allowed.
2. **No cross-imports between slices of the same layer.** Entities may reference each other only through `@x`
   (`entities/task/@x/project.ts`), sparingly, with a comment why.
3. **Public API**: other slices import only from a slice's `index.ts`; server-only code (Server Components that fetch,
   `server-only` modules) is exported from `index.server.ts` so client bundles never pull it in.
   No `export *`. No index files inside segments. In `shared/ui` and `shared/lib` give each component/lib its own index.
   Inside a slice use relative imports; across slices use the `@/` alias.
4. **Segments by purpose**: `ui`, `model`, `api`, `lib`, `config` (+ `routes`, `i18n` in shared). Never `components`,
   `hooks`, `types`, `utils`, `helpers`.
5. **Names from the ubiquitous language** (`docs/ubiquitous-language.md`): slices, components, UI labels and messages use
   the same terms as the backend (Task, Member, Archive …) — no synonyms like "ticket" or "collaborator".
6. **Not everything is a feature.** Put UI in the page slice until it is reused. Optimize for a newcomer finding the key
   interactions fast.
7. `shared` has no business logic (business-themed visuals are fine). `_app` and `shared` have segments, no slices.
8. Route files in `app/` are thin re-exports (component + `metadata`/`generateMetadata`). No logic there.
9. **Server Components by default**; `'use client'` only on interactive leaves.

## Data & state

| Kind | Tool |
|---|---|
| server state | TanStack Query (`entities/*/api` define query options + keys; `features/*/model` define mutations) |
| filters, pagination, sort | URL search params (survive reload — AC07) |
| forms | React Hook Form + Zod resolver (schemas derived from generated contract types) |
| local UI | `useState` |
| global UI state | Zustand only with a written reason (none expected) |

- **Query keys** are built by factories in `entities/<x>/api/keys.ts`, always include `projectId` and filters:
  `['projects', projectId, 'tasks', { status, priority, assignee, q, sort, page, limit }]`.
- **SSR prefetch + hydration** (at least project details): Server Component in `_pages/project-details` creates a
  per-request QueryClient (React `cache`), prefetches with the **server API client** (internal URL, forwards the incoming
  cookies), wraps the client part in `<HydrationBoundary state={dehydrate(qc)}>`. Browser uses one singleton client.
  Never create a module-level QueryClient on the server (would share private data between users — AC07).
- **Logout** clears the query cache (`queryClient.clear()`) and redirects.
- **Optimistic status change** (features/change-task-status/model): onMutate → cancelQueries → snapshot → setQueryData →
  return snapshot; onError → restore; on 409 → toast "Task was changed by someone else" + invalidate; onSettled →
  invalidate (return the promise). AC08.
- **Import progress**: `refetchInterval: (q) => isTerminal(q.state.data?.status) ? false : 1500`.

## API client (`shared/api`)

- Types come from `packages/contracts` (generated from the backend OpenAPI). Never import backend code.
- Browser client: base URL `/api/v1` (same origin via Nginx), `credentials: 'include'`, adds `X-CSRF-Token` from the
  readable csrf cookie on unsafe methods, parses the error envelope into a typed `ApiError { code, message, requestId, details }`.
- **Refresh**: on 401 call `/auth/refresh` **once**, shared by all concurrent requests (single in-flight promise), then
  retry the original request once. If refresh fails → clear cache, go to `/login`. Never loop.
- Server client (`index.server.ts`, `import 'server-only'`): base URL from runtime env `API_INTERNAL_URL`
  (e.g. `http://backend:3000/api/v1`), forwards only the auth cookies from `next/headers` `cookies()`, only to that URL.
- Env: `NEXT_PUBLIC_*` is inlined at build time — don't put runtime-varying values there. `API_INTERNAL_URL` is runtime.

## UI

shadcn/ui components live in `shared/ui/<component>`. Every async view has loading, error (with requestId), and empty states.
Forms: labels, `aria-invalid`, error text linked via `aria-describedby`, keyboard-only usable. Responsive down to ~360px.
Drag-and-drop board (decision #11) reuses the change-task-status mutation — no second code path.

## Enforcement

Steiger (`steiger ./src` with `@feature-sliced/steiger-plugin`) + ESLint import boundaries in CI. Configure Steiger for
the `_app`/`_pages` names (check its docs/config options for renamed layers; if unsupported, ask the user).
A fixture with a forbidden cross-import proves the lint fails (AC14).
