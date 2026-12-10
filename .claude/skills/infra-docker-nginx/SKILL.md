---
name: infra-docker-nginx
description: Use for Docker/Compose, Nginx (edge proxy + per-IP rate limiting), GitHub Actions CI, Redis/BullMQ operations, backups, and the runbook failure labs in this repo.
---

# Infra: Compose, Nginx, CI, reliability

Theory/citations: `references/nginx.md`, `references/docker-compose.md`. Re-fetch the subpart's "Read first" pages.

## Compose topology

| service | image | public? | notes |
|---|---|---|---|
| `nginx` | nginx (stable, alpine) | **only public port** (80, optional 443) | `/api/` → backend, rest → frontend; rate limit auth by IP |
| `frontend` | apps/web standalone | no | `API_INTERNAL_URL=http://backend:3000/api/v1` |
| `backend` | apps/api | no | scalable to 2 replicas (lab 8) — no `container_name`, no host ports |
| `worker` | apps/worker | no | `stop_grace_period` ≥ longest batch |
| `migrate` | apps/api image, different command | no | one-shot `migration:run`; others `depends_on: service_completed_successfully` |
| `postgres` | postgres (pinned major) | no (dev override may publish) | healthcheck `pg_isready`, volume `postgres_data` |
| `redis` | redis (pinned) | no | `--appendonly yes --appendfsync everysec --maxmemory-policy noeviction`, volume `redis_data` |

Named volumes: `postgres_data`, `redis_data`, `uploads_data` (mounted into backend **and** worker at the same path).
Networks: `edge` (nginx, frontend, backend) and `internal` (backend, worker, migrate, postgres, redis; frontend needs backend
only). `depends_on` with `service_healthy` controls start order only — apps must still reconnect at runtime.

`compose.dev.yaml` override: bind-mount sources, run `pnpm dev` with hot reload, keep container `node_modules` in a named/
anonymous volume so host `node_modules` never shadows them, may publish postgres/redis ports to localhost.

## Dockerfiles

Multi-stage per app: `base` (node + corepack pnpm) → `deps` (`pnpm fetch` / install with frozen lockfile, cached by
lockfile layer) → `build` (`pnpm --filter <app>... build`, `pnpm deploy --prod` for api/worker) → `runtime` (slim, non-root
`node` user, only build output + prod deps, `HEALTHCHECK` or compose healthcheck, `CMD ["node", …]` exec form so signals reach Node).
Web: Next `output: 'standalone'`, copy `.next/standalone`, `.next/static`, `public`; `outputFileTracingRoot` = repo root.
`.dockerignore`: node_modules, .next, dist, .git, .env*, coverage, test artifacts.

## Nginx (decisions #5–#7)

- Single public entrypoint; `server_tokens off`; `client_max_body_size 11m` (10 MiB file + multipart overhead; the app
  enforces exactly 10 MiB).
- **Request id**: `proxy_set_header X-Request-Id $request_id;` — Nginx generates it; backend uses it as `requestId`
  (generate one if missing, e.g. when SSR calls the backend directly).
- **Client IP**: Nginx is the edge → key = `$binary_remote_addr`. Do **not** trust incoming `X-Forwarded-For`; overwrite it:
  `proxy_set_header X-Forwarded-For $remote_addr; proxy_set_header X-Real-IP $remote_addr;`. Backend sets Express
  `trust proxy` to exactly 1 hop so `req.ip` is the client IP for logs and the per-account throttle.
- **Rate limit**: one zone, strict, only for `POST /api/v1/auth/(login|register|refresh)`. Values come from env via the
  official image's template mechanism (`/etc/nginx/templates/*.template` → envsubst at start) because the `rate=`
  parameter can't take variables in open-source Nginx. Rejections return **429** with the API's JSON error envelope and
  a `Retry-After` header. Logged at `warn`.

```nginx
# infra/nginx/templates/default.conf.template  (sketch — verify every directive in the docs)
limit_req_zone $binary_remote_addr zone=auth_per_ip:10m rate=${NGINX_AUTH_RATE};
upstream backend  { server backend:3000;  keepalive 16; }
upstream frontend { server frontend:3000; keepalive 16; }

server {
  listen 80;
  server_tokens off;
  client_max_body_size 11m;
  limit_req_status 429;
  limit_req_log_level warn;

  location ~ ^/api/v1/auth/(login|register|refresh)$ {
    limit_req zone=auth_per_ip burst=${NGINX_AUTH_BURST} nodelay;
    error_page 429 = @rate_limited;
    include /etc/nginx/snippets/proxy-backend.conf;
  }
  location /api/ { include /etc/nginx/snippets/proxy-backend.conf; }
  location /     { proxy_pass http://frontend; include /etc/nginx/snippets/proxy-common.conf; }

  location @rate_limited {
    default_type application/json;
    add_header Retry-After 60 always;
    return 429 '{"code":"RATE_LIMITED","message":"Too many requests, try again later","requestId":"$request_id"}';
  }
}
```
Defaults in `.env.example`: `NGINX_AUTH_RATE=10r/m`, `NGINX_AUTH_BURST=5`. Note for the defense: the zone lives in one
Nginx instance's shared memory — several Nginx hosts would each count separately (sync is commercial-only).
Next.js SSR calls the backend directly on the internal network, so those calls bypass Nginx limits — SSR never calls the
auth mutation endpoints.

## Reliability checklist

- Env validated at startup (zod) for api, worker, web server; fail fast with a clear message.
- Postgres/Redis reconnect: TypeORM pool retries; ioredis retry strategy; readiness endpoint reports dependency state.
- Graceful shutdown: Nest `enableShutdownHooks()`; worker awaits `worker.close()` on SIGTERM.
- API never answers 202 for an import unless the import + outbox rows are committed in PostgreSQL.

## CI (GitHub Actions)

Jobs: `install` (pnpm cache, `pnpm install --frozen-lockfile`) → `lint` (eslint, dependency-cruiser, steiger) →
`typecheck` → `test-unit` → `test-integration` (Testcontainers; Docker is available on ubuntu runners) →
`e2e` (compose up, Supertest + Playwright) → `build-images` (buildx with cache). Migrations up/down/up check runs in
integration. No paid services, no deploy (decision #11).

## Runbook labs

Each lab in `docs/runbook.md` has: goal · commands · expected · actual output (pasted) · explanation.
Labs 1–8 from the assignment + lab 9 "Nginx auth rate limit" (burst then 429 with JSON envelope; other routes unaffected;
spoofed `X-Forwarded-For` doesn't bypass it). Only on disposable local data.
