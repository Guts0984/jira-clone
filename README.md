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
pnpm install
pnpm build
pnpm --filter @app/api start     # http://localhost:3000/api/v1/health
pnpm --filter @app/web dev       # http://localhost:3000 (set PORT for the api to avoid a clash)
```

Docker images (one per app, build from the repo root):

```sh
docker build -f infra/docker/api.Dockerfile -t jira-api .
docker build -f infra/docker/worker.Dockerfile -t jira-worker .
docker build -f infra/docker/web.Dockerfile -t jira-web .
```

`docker compose up --build` (the production-like stack behind Nginx) is added in I3–I4.

## Checks

```sh
pnpm lint        # ESLint + Prettier check
pnpm typecheck   # tsc in every package
pnpm test        # unit tests (Vitest) in every package
pnpm build       # build every package
```
