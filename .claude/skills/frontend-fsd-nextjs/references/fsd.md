# Feature-Sliced Design — distilled notes (paraphrased; re-read the sources)

Sources (read 2026-12-09):
- https://feature-sliced.design/docs/get-started/overview
- https://feature-sliced.design/docs/reference/layers
- https://feature-sliced.design/docs/reference/slices-segments
- https://feature-sliced.design/docs/reference/public-api
- https://feature-sliced.design/docs/guides/tech/with-nextjs
- https://feature-sliced.design/docs/guides/examples/auth
- Linter: https://github.com/feature-sliced/steiger

## Layers (top → bottom)
App · Processes (deprecated — don't use) · Pages · Widgets · Features · Entities · Shared.
A module may import only from layers **strictly below**. App and Shared have no slices (segments directly) and
their segments may import each other.

## What goes where
- **Shared**: connection to the outside world (API client, env, 3rd-party libs) and self-contained libs. No business
  logic. Segments: `api`, `ui`, `lib` (in this project named `helpers`, #95; focused, each with one area, documented — no `utils` dump), `config`,
  `routes`, `i18n`.
- **Entities**: business concepts (User, Task, Project…). May have `model` (data, validation schemas), `api`
  (requests), `ui` (reusable visual representation; behaviour injected via props/slots). Entity slices don't import
  each other; interaction logic belongs higher (features/pages). If one entity contains another, use `@x`.
- **Features**: the main user interactions, usually involving entities. "Not everything needs to be a feature" — a
  good signal is reuse across pages. Segments: `ui` (forms), `api`, `model` (validation, internal state), `config`.
- **Widgets**: large self-sufficient UI blocks; useful when reused or when a page has several big independent blocks.
  If a block is most of a page and not reused, keep it in the page. Page layouts can live here.
- **Pages**: screens; usually one slice per page; very similar pages (login/register) may share one. Non-reused
  blocks stay in the page. Segments: `ui` (incl. loading/error boundaries), `api` (data fetching).
- **App**: app-wide technical/business concerns (providers, analytics); segments like `routes`, `store`, `styles`, `entrypoint`.

## Slices & segments
- Slices: zero coupling to siblings, high cohesion, names free (business domain). Slice groups (folders of slices) may
  not hold shared code.
- Segment names describe **purpose**, not essence: avoid `components`, `hooks`, `types`.

## Public API
- A slice's index file is a contract and a gate: expose only what's needed; changes to it signal breaking changes.
- Avoid `export *` (hides the interface, leaks internals).
- Index-file pitfalls: circular imports (inside a slice use relative imports), bundle bloat in `shared/ui`/`shared/lib`
  (one index per component/lib), index files don't physically block deep imports (use Steiger), many index files slow
  dev servers (no index files inside segments of sliced layers).
- Split the public API per environment only when bundling actually mixes server and client code.

## Next.js App Router (official guide)
- Keep Next's `app/` at the project root; put FSD in `src/`.
- Rename FSD layers **`app` → `_app`** and **`pages` → `_pages`** (the guide says not to call them `views`).
- Route files re-export page components and metadata from `@/_pages/...`. Route-handler logic lives in
  `src/_app/api-routes` and is re-exported from `app/api/.../route.ts`.
- `middleware`/`proxy` and `instrumentation` files go in the project root next to `app/`.
- Server-only modules exported from `index.ts` can leak into client bundles when a Client Component imports the slice →
  add `index.server.ts` for server-only exports and keep `index.ts` client-safe.
- FSD is for frontends; backend code with many endpoints should be a separate monorepo package (we do that).

## Auth example
- Login/register UI: a `login` slice in Pages (form in `ui`, Zod schema in `model`; request in `shared/api` or the
  slice's `api`). Use a widget only if the login form is a dialog reused across pages.
- Tokens: cookies preferred — almost no frontend architecture needed; cookie plumbing for a server framework goes in `shared/api`.
- Refresh: an API-client middleware in Shared detects expiry, refreshes, retries.
- Logout request next to login in `shared/api`, or in the `api` segment of the widget with the logout button.
- Auto-logout: clear the user/token store when refresh or logout fails.
