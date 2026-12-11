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
    api/ config/ ui/ helpers/  # the FSD shared layer, directly in src (no shared/ folder, decision #91)
```

## Rules

1. **Imports only go down**: `_app → _pages → widgets → features → entities → api/config/ui/helpers`. Skipping layers is allowed.
2. **No cross-imports between slices of the same layer.** Entities may reference each other only through `@x`
   (`entities/task/@x/project.ts`), sparingly, with a comment why.
3. **No `index.ts` files (decision #90)**: import the file directly, e.g. `@/ui/button`, `@/_pages/login/ui/login-page`.
   Server-only files start with `import 'server-only'`.
4. **Segments by purpose**: `ui`, `model`, `api`, `helpers` (FSD calls it `lib`, #95), `config` (top-level `src/api|config|ui|helpers` hold what FSD calls shared). Never `components`,
   `hooks`, `types`, `utils`.
5. **Names from the ubiquitous language** (`docs/ubiquitous-language.md`): slices, components, UI labels and messages use
   the same terms as the backend (Task, Member, Archive …) — no synonyms like "ticket" or "collaborator".
6. **Not everything is a feature.** Put UI in the page slice until it is reused. Optimize for a newcomer finding the key
   interactions fast.
7. `src/api|config|ui|helpers` (FSD shared) have no business logic (business-themed visuals are fine) and no slices.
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

## API client (`src/api`)

- Types come from `packages/contracts` (generated from the backend OpenAPI). Never import backend code.
- Browser client: base URL `/api/v1` (same origin via Nginx), `credentials: 'include'`, adds `X-CSRF-Token` from the
  readable csrf cookie on unsafe methods, parses the error envelope into a typed `ApiError { code, message, requestId, details }`.
- **Refresh**: on 401 call `/auth/refresh` **once**, shared by all concurrent requests (single in-flight promise), then
  retry the original request once. If refresh fails → clear cache, go to `/login`. Never loop.
- Server client (`src/api/server-client.ts`, `import 'server-only'`): base URL from runtime env `API_INTERNAL_URL` (backend origin; paths carry `/api/v1`)
  (e.g. `http://backend:3000`), forwards only the `access_token` cookie from `next/headers` `cookies()`, only to that URL.
- Env: `NEXT_PUBLIC_*` is inlined at build time — don't put runtime-varying values there. `API_INTERNAL_URL` is runtime.

## UI

**Look and feel is part of "done" (decision #89).** The user cares most about the frontend:
- Build every screen from shadcn/ui components; add the ones a screen needs (`shadcn add …`, then move into
  `src/ui/<name>.tsx`, where the CLI puts it — no folder, no index). Never hand-roll what shadcn has (inputs, dialogs, menus, badges, skeletons, toasts).
- Use the brand theme in `src/_app/styles/globals.css` (indigo primary, Geist font), not shadcn's neutral defaults.
- Designed screens: page header (title + description + primary action), cards with spacing, lucide icons,
  status/priority as colored Badges, Skeletons for loading, friendly empty states with an icon and a call to action,
  toasts (Sonner) for mutation results, hover/focus states, dark-mode-safe colors.
- Check each screen in the browser (dev stack) at 360 / 768 / 1280 px before calling a subpart done.

shadcn/ui components live in `src/ui/<component>.tsx`. Every async view has loading, error (with requestId), and empty states.
Forms: labels, `aria-invalid`, error text linked via `aria-describedby`, keyboard-only usable. Responsive down to ~360px.
Drag-and-drop board (decision #11) reuses the change-task-status mutation — no second code path.

## Enforcement

None for the frontend (decision #90: Steiger and the ESLint public-API rule were removed at the author's request).
Layer direction and no cross-slice imports are kept by review. AC14 is covered by the backend fixtures only.
