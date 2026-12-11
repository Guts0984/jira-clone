# Part F — Frontend (Next.js App Router + FSD)

Skill: `frontend-fsd-nextjs`. Slice names, UI labels and messages use the terms from `docs/ubiquitous-language.md`. Each subpart keeps ESLint green (no `index.ts` files, no Steiger — decision #90), uses only generated contract types,
and has loading / error / empty states for what it adds. Every screen must look designed and eye-appealing, built from shadcn/ui components with the brand theme — not raw defaults (decision #89). Playwright tests are added with the flow they cover.

---

### F1 — FSD skeleton, providers, shared UI `[x]`
**Depends on:** B4 (first slice is auth), I6
**Read first:** FSD overview, layers, slices-segments, public-api, with-nextjs; TanStack advanced-ssr; shadcn/ui install
docs for Next.js; Next.js server & client components; Next.js proxy.
**Scope:**
- [x] `app/` (routing only), `src/_app` (Providers with `getQueryClient` pattern, global styles), `src/{api,ui,helpers,config}` (no `shared/` folder, #91).
- [x] shadcn/ui into `src/ui` (one file per component, no index — #90); Tailwind setup per shadcn docs.
- [x] `src/config`: zod-validated env split into public (build-time `NEXT_PUBLIC_*`) and server runtime (`API_INTERNAL_URL`).
- [x] Path alias `@/` → `src/`; direct file imports, no `index.ts` (decision #90).
- [x] Base layouts: `(auth)` and `(dashboard)` route groups; root error/not-found pages.
**Done when:** web builds in Docker, lint passes, page renders through Nginx.
**Review focus:** layer placement; that server-only files carry `import 'server-only'`.

### F2 — API client, auth refresh, server client `[x]`
**Depends on:** F1
**Read first:** FSD auth example; Next.js `cookies()` and data-security guide; OWASP CSRF (client side).
**Scope:**
- [x] `src/api`: typed fetch wrapper over generated contracts (openapi-fetch or own), `ApiError` from the envelope.
- [x] Browser: `credentials: 'include'`, CSRF header on unsafe methods, **single-flight refresh** on 401 then one retry,
  failure → `queryClient.clear()` + redirect to `/login`; no infinite loops (unit tests with mocked fetch: 5 parallel 401s → 1 refresh).
- [x] Server (a file with `import 'server-only'`): `API_INTERNAL_URL`, forwards only auth cookies, never to other hosts.
- [x] Finalize P10 (SSR + expired access token) with the user, then implement it. → #92: client refreshes.
**Done when:** unit tests green.
**Review focus:** refresh concurrency; cookie forwarding scope.

### F3 — Auth screens & session `[x]`
**Depends on:** F2
**Scope:**
- [x] `_pages/login` slice (login + register screens, RHF + Zod, a11y) — P8; `entities/user` (`me` query, user card UI).
- [x] Logout (header widget or `features/logout` if reused) → server logout → `queryClient.clear()` → `/login`.
- [x] `proxy.ts`: no session cookie (`csrf_token`, #94) → redirect protected routes (`/`, `/projects/*`) to `/login` (optimistic only).
- [x] Display 429 (Nginx rate limit / account lock) messages nicely.
- [x] Playwright: register → login → see projects page → logout → back button doesn't show private data.
**Done when:** Playwright auth flow green against compose.

### F4 — Projects list, create/edit/archive, project shell `[x]`
**Depends on:** F3, B6
**Scope:**
- [x] `entities/project` (query keys, queries, card UI), `_pages/projects` list (pagination in URL), create-project form,
  `_pages/project-details` shell with sidebar (widget only if reused across project pages), edit + archive (Owner only;
  archived banner, mutations hidden/disabled — backend still authoritative).
**Done when:** UI flows work; viewer sees read-only UI.

### F5 — Task list/board with SSR hydration & URL filters `[x]`
**Depends on:** F4, B9
**Read first:** TanStack advanced-ssr, query-keys; Next.js searchParams.
**Scope:**
- [x] `entities/task` (keys incl. projectId + filters, list/detail queries, task card/row UI).
- [x] Project details page: Server Component prefetches project + first task page with the server client into a
  per-request QueryClient → `HydrationBoundary`; client list uses the same keys.
- [x] Filters/search/sort/pagination stored in URL; board view (columns by status) + list view.
- [x] Playwright AC07: set filters → reload → same filters & results; user A then user B in same browser context/server →
  B never sees A's data (SSR cache isolation).
**Done when:** AC07 green.
**Review focus:** where the QueryClient is created on the server.

### F6 — Task create/edit/details, change status (optimistic), drag-and-drop `[x]`
**Depends on:** F5
**Read first:** TanStack optimistic updates; dnd-kit docs (accessibility section).
**Scope:**
- [x] `features/create-task`, task details page/panel with edit form (sends `version`), soft delete.
- [x] `features/change-task-status`: optimistic update per the skill recipe; 409 → rollback + toast + refetch.
- [x] Drag-and-drop between board columns (decision #11) using the same mutation; keyboard alternative (status select).
- [x] Playwright AC08: forced API error → UI rolls back; concurrent edit → 409 message and fresh data.
**Done when:** AC08 green.

### F7 — Members management `[x]`
**Depends on:** F4, B6
**Scope:** members list, add by email, change role, remove (confirm dialog explains the member's tasks will be unassigned shortly — eventually consistent, decision #8);
controls shown per role; errors from backend (403/409) displayed.
**Done when:** manual check per role + one Playwright test (admin cannot grant Admin).

### F8 — Attachments UI (shrunk) `[ ]`
**Depends on:** F6, B12
**Scope (no comments, #96):** attachments card on the task page: list, upload with a client-side type/size pre-check
(server still validates), download link, delete (uploader or Owner/Admin).
**Done when:** Playwright: upload PDF ok, `.exe` renamed `.pdf` rejected with a message.

### F9 — Activity view (simple) `[ ]`
**Depends on:** F4, B13
**Scope (#96):** "Activity" tab in the project shell: list with actor, action text (`ACTION_LABELS` map in
`entities/activity`, unknown actions shown as is), time; pager; loading/empty/error states. No filters, no test beyond
the page rendering in an existing e2e flow.

### F10 — CSV import UI `[ ]`
**Depends on:** F4, W4
**Scope:** `features/import-tasks`: upload (Owner/Admin), receive `importId`, polling with `refetchInterval` that stops at
terminal status, progress bar (processed/total, succeeded, failed), error report table with row numbers, link to tasks.
**Done when:** Playwright with a small CSV (with invalid rows) shows correct counters and stops polling.

### F11 — Accessibility & responsive pass `[-]`
Cut by the author (#96). Each screen is still built with labels, keyboard use and 360/768/1280 px checks (decision #89).
