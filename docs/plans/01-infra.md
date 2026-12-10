# Part I — Infrastructure: monorepo, Docker, Nginx, CI (mentor stage 2)

Skill: `infra-docker-nginx`. Production-like `docker compose up --build` must work at the end of I4.

---

### I1 — Monorepo skeleton `[x]`
**Depends on:** D5
**Read first:** https://pnpm.io/workspaces , https://pnpm.io/docker , https://docs.nestjs.com/first-steps ,
https://nextjs.org/docs/app/getting-started/installation , https://vitest.dev/guide/projects (workspace/projects config).
**Scope:**
- [x] `pnpm-workspace.yaml`, root `package.json` scripts (`lint`, `typecheck`, `test`, `test:int`, `test:e2e`, `build`),
  `packageManager` pinned, `.nvmrc`/`engines` (current Node LTS).
- [x] `tsconfig.base.json` (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` if workable), ESLint flat config,
  Prettier, `@typescript-eslint/no-explicit-any: error`.
- [x] Packages: `apps/api` (Nest, `/api/v1/health` only), `apps/worker` (Nest standalone context, logs "ready"),
  `apps/web` (Next.js App Router, one page), `packages/backend-core` (empty public index), `packages/contracts` (placeholder).
- [x] Vitest wired per package; one trivial test each.
- [x] `.gitignore` (incl. `docs/books/` — the author's book copy is never committed), `.editorconfig`, `.env.example` (placeholders only), README skeleton (prerequisites + "how to run").
- [x] Update CLAUDE.md §6 Commands.
**Done when:** `pnpm install && pnpm lint && pnpm typecheck && pnpm test && pnpm build` pass from a clean clone.
**Review focus:** versions chosen (list them in the note), TS strictness.

### I2 — Dockerfiles `[x]`
**Depends on:** I1
**Read first:** docker multi-stage, build cache, pnpm docker guide, Next.js standalone output, Next with-docker example.
**Scope:**
- [x] `infra/docker/api.Dockerfile`, `worker.Dockerfile`, `web.Dockerfile`: multi-stage, frozen lockfile, `pnpm deploy --prod`
  (api/worker), standalone (web) with `public` + `.next/static` copied, non-root user, exec-form CMD.
- [x] Root `.dockerignore`.
- [x] Also a deliberately naive `infra/docker/api.single-stage.Dockerfile` for lab 7 (marked "lab only").
**Done when:** `docker build` succeeds for all three; containers start and answer health; `docker run --user` shows non-root.
**Review focus:** layer order & cache, what ends up in the runtime image.

### I3 — Compose (prod-like + dev override) `[x]`
**Depends on:** I2
**Read first:** compose startup order, multiple compose files/merge, networking, volumes; postgres & redis image docs;
BullMQ going-to-production (Redis settings).
**Scope:**
- [x] `compose.yaml`: services `nginx`, `frontend`, `backend`, `worker`, `migrate` (one-shot; for now a no-op script until B2),
  `postgres`, `redis`; volumes `postgres_data`, `redis_data`, `uploads_data`; networks `edge` / `internal`; healthchecks;
  `depends_on` conditions; Redis AOF + `noeviction`; no DB/Redis ports published; `stop_grace_period` on worker.
- [x] `compose.dev.yaml`: bind mounts + hot reload for api/worker/web; container node_modules protected; optional local
  ports for postgres/redis bound to 127.0.0.1.
- [x] Env per service via `env_file`/`environment`; startup env validation stubs in each app (zod).
**Done when:** `docker compose up --build` → all healthy; `docker compose -f compose.yaml -f compose.dev.yaml up` hot-reloads
a change in api and web.
**Review focus:** what is public, start order vs runtime reconnect.

### I4 — Nginx edge + per-IP auth rate limit `[x]`
**Depends on:** I3
**Read first:** nginx `ngx_http_limit_req_module`, `ngx_http_proxy_module`, `ngx_http_upstream_module`, `$request_id` in
varindex, Docker Hub nginx page (templates/envsubst section), OWASP HTTP Headers cheat sheet.
**Scope:**
- [x] `infra/nginx/templates/default.conf.template` + `infra/nginx/snippets/*.conf` per the `infra-docker-nginx` skill:
  `/api/` → backend upstream, `/` → frontend upstream, websockets/HMR headers in dev only, `client_max_body_size 11m`,
  `server_tokens off`, basic security headers, `X-Request-Id: $request_id` forwarded, `X-Forwarded-For`/`X-Real-IP`
  overwritten with `$remote_addr`, access log with `$request_id` and `$limit_req_status`.
- [x] `limit_req_zone $binary_remote_addr zone=auth_per_ip:10m rate=${NGINX_AUTH_RATE}` applied with
  `burst=${NGINX_AUTH_BURST} nodelay` to `POST /api/v1/auth/(login|register|refresh)` only; `limit_req_status 429`;
  `@rate_limited` returns the JSON error envelope + `Retry-After`.
- [x] Defaults in `.env.example`: `NGINX_AUTH_RATE=10r/m`, `NGINX_AUTH_BURST=5`; compose passes them to nginx.
- [x] Backend: Express `trust proxy` = 1 hop; request-id middleware reads `X-Request-Id` (generates if absent).
- [x] `scripts/check-rate-limit.sh`: hits login N times, asserts 429 after the burst, asserts JSON body, asserts
  `/api/v1/health` not limited, asserts spoofed `X-Forwarded-For` doesn't reset the counter.
- [x] `docs/runbook.md` lab 9 stub (filled with real output in Q3).
**Done when:** script passes against `docker compose up`; `nginx -t` passes in the container.
**Review focus:** the regex location only matches the three endpoints; envsubst doesn't touch Nginx `$variables`.

### I5 — CI skeleton `[x]`
**Depends on:** I1 (I2 for image build job)
**Read first:** https://docs.github.com/actions , https://pnpm.io/continuous-integration , docker/build-push-action docs.
**Scope:**
- [x] `.github/workflows/ci.yml`: pnpm setup + cache, `install --frozen-lockfile`, `lint`.
- [ ] ~~`typecheck`, `test`, `build`, `docker buildx build` for 3 images, integration/e2e jobs~~ — **not in CI by the author's
  decision #75** (deviation from assignment §9).
- [x] Concurrency group to cancel outdated runs.
**Done when:** workflow YAML validates (`actionlint` if available) and the same commands pass locally.
**Review focus:** no secrets needed; caching keys.

### I6 — Architecture lint (backend + FSD) `[~]`
**Depends on:** I1
**Read first:** https://github.com/sverweij/dependency-cruiser (rules reference), https://github.com/feature-sliced/steiger ,
FSD public-api page.
**Scope:**
- [x] `.dependency-cruiser.cjs`: domain → no `@nestjs`, `typeorm`, `ioredis`, `bullmq`, `express`, no `application`/
  `infrastructure`/`presentation`; application → no `infrastructure`/`presentation`; no cross-context deep imports; no cycles.
- [x] Steiger config for `apps/web/src` with the `_app`/`_pages` naming (check the plugin's config for renamed layers; ask if
  unsupported) + ESLint import restriction for cross-slice deep imports.
- [x] `pnpm lint` runs both; CI job included.
- [x] Negative fixtures (`tools/arch-fixtures/…`) + a test script that runs the linters on them and **expects failure** (AC14).
**Done when:** clean repo passes; each fixture fails with a readable message.
**Review focus:** rules are strict enough to catch a domain→TypeORM import and a feature→feature import.
