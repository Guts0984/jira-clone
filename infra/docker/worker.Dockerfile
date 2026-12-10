# syntax=docker/dockerfile:1
# Build from the repo root:  docker build -f infra/docker/worker.Dockerfile -t jira-worker .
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
    pnpm install --frozen-lockfile --store-dir /pnpm/store --filter "@app/worker..."
# 2. Sources: changes here do not reinstall dependencies.
COPY tsconfig.base.json ./
COPY packages packages
COPY apps/worker apps/worker
# "@app/worker..." = the worker and the workspace packages it depends on, built in dependency order.
RUN pnpm --filter "@app/worker..." build
# Copy the worker with its production dependencies only (dev tools stay behind) to /prod/worker.
RUN pnpm --filter @app/worker --prod deploy /prod/worker

FROM node:${NODE_VERSION}-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /prod/worker ./
# Non-root: the "node" user (uid 1000) comes with the official image.
USER node
# No port and no HEALTHCHECK: the worker serves no HTTP. A queue-based liveness check comes with W1.
# Exec form: Node is PID 1 and receives SIGTERM directly (graceful shutdown).
CMD ["node", "dist/main.js"]
