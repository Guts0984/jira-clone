# syntax=docker/dockerfile:1
# Build from the repo root:  docker build -f infra/docker/api.Dockerfile -t jira-api .
# Stages: base (Node + pnpm) -> build (install, compile, prune) -> runtime (only output + prod deps).

ARG NODE_VERSION=24.18.0
ARG PNPM_VERSION=12.28.0

FROM ghcr.io/pnpm/pnpm:${PNPM_VERSION} AS pnpm

FROM node:${NODE_VERSION}-slim AS base
COPY --from=pnpm /opt/pnpm /opt/pnpm
RUN for bin in pnpm pn pnpx pnx; do ln -s "/opt/pnpm/$bin" "/usr/local/bin/$bin"; done
WORKDIR /app

FROM base AS build
# 1. Manifests + lockfile only: this layer (and the install below) is rebuilt only when dependencies change.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
COPY apps/web/package.json apps/web/
COPY packages/backend-core/package.json packages/backend-core/
COPY packages/contracts/package.json packages/contracts/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir /pnpm/store --filter "@app/api..."
# 2. Sources: changes here do not reinstall dependencies.
COPY tsconfig.base.json ./
COPY packages packages
COPY apps/api apps/api
# "@app/api..." = the api and the workspace packages it depends on, built in dependency order.
RUN pnpm --filter "@app/api..." build
# Copy the api with its production dependencies only (dev tools stay behind) to /prod/api.
RUN pnpm --filter @app/api --prod deploy /prod/api

FROM node:${NODE_VERSION}-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /prod/api ./
# Non-root: the "node" user (uid 1000) comes with the official image.
USER node
EXPOSE 3000
# Liveness probe without curl (not in the slim image).
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/v1/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
# Exec form: Node is PID 1 and receives SIGTERM directly (graceful shutdown).
CMD ["node", "dist/main.js"]
