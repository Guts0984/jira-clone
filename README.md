# Project Management Platform (mini-Jira)

Trainee/Junior fullstack challenge: a small Jira-like tool with projects, members and roles, tasks on a
board, comments, attachments, activity and CSV import. Monorepo: NestJS API + worker, Next.js web app.

Status: **platform skeleton** (stage 2). Features are added slice by slice, see `docs/plans/README.md`.

## Repository layout

| Path                    | What                                                                     |
| ----------------------- | ------------------------------------------------------------------------ |
| `apps/api`              | NestJS HTTP API (`/api/v1/...`)                                          |
| `apps/worker`           | NestJS standalone worker (outbox relay, queue consumers, policies)       |
| `apps/web`              | Next.js App Router frontend (Feature-Sliced Design)                      |
| `packages/backend-core` | shared backend kernel used by `api` and `worker`                         |
| `packages/contracts`    | API types for the web app, generated from the OpenAPI document           |
| `docs/`                 | assignment, design (event storming, ERD, API, ADRs), plans, review notes |

## Prerequisites

- Node.js **24** (LTS) — `.nvmrc` pins it (`fnm use` / `nvm use`)
- pnpm **12** — the exact version is pinned in `package.json` (`packageManager`); pnpm switches to it automatically
- Docker with Compose v2 (from stage I3)

## How to run

```sh
cp .env.example .env               # set POSTGRES_PASSWORD
docker compose up --build          # production-like stack: http://localhost:8080
```

Only Nginx is published (port `HTTP_PORT`, default 8080): `/api/` goes to the backend, everything else to the
web app. PostgreSQL, Redis, backend, worker and frontend are reachable only inside Docker. `migrate` runs once
and exits before the backend and worker start.

Development with hot reload (source folders are bind-mounted; PostgreSQL and Redis are also published on
`127.0.0.1:5432` / `127.0.0.1:6379`):

```sh
pnpm dev        # = docker compose -f compose.yaml -f compose.dev.yaml up --build
```

Auth endpoints (`POST /api/v1/auth/login|register|refresh`) are rate-limited per client IP at Nginx
(`NGINX_AUTH_RATE`, `NGINX_AUTH_BURST` in `.env`). Check it against a running stack: `scripts/check-rate-limit.sh`.

Stop with `docker compose down` (data volumes are kept); `docker compose down -v` also deletes the data.

Without Docker, the apps need their variables set: api `DATABASE_URL`; worker `DATABASE_URL`, `REDIS_URL`;
web `API_INTERNAL_URL`. Each app refuses to start when one is missing or invalid.

## Checks

```sh
pnpm lint        # ESLint + Prettier check + architecture rules (dependency-cruiser, Steiger)
pnpm typecheck   # tsc in every package
pnpm test        # unit tests (Vitest) in every package + architecture fixtures
pnpm build       # build every package
```
