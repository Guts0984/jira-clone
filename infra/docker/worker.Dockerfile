# syntax=docker/dockerfile:1

ARG NODE_VERSION=24.18.0
ARG PNPM_VERSION=12.28.0

FROM ghcr.io/pnpm/pnpm:${PNPM_VERSION} AS pnpm

FROM node:${NODE_VERSION}-slim AS base
COPY --from=pnpm /opt/pnpm /opt/pnpm
RUN for bin in pnpm pn pnpx pnx; do ln -s "/opt/pnpm/$bin" "/usr/local/bin/$bin"; done
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
COPY apps/web/package.json apps/web/
COPY packages/backend-core/package.json packages/backend-core/
COPY packages/contracts/package.json packages/contracts/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir /pnpm/store --filter "@app/worker..."
COPY tsconfig.base.json ./
COPY packages packages
COPY apps/worker apps/worker

FROM deps AS dev
# `nest start --watch` stops the old process with `ps`; without it the old one keeps the port.
RUN apt-get update && apt-get install -y --no-install-recommends procps && rm -rf /var/lib/apt/lists/*
RUN pnpm --filter @app/backend-core build
CMD ["pnpm", "--filter", "@app/worker...", "--parallel", "dev"]

FROM deps AS build
RUN pnpm --filter "@app/worker..." build
RUN pnpm --filter @app/worker --prod deploy /prod/worker

FROM node:${NODE_VERSION}-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /prod/worker ./
# A new named volume copies this directory with its owner, so the non-root user can write uploads.
RUN mkdir /app/uploads && chown node:node /app/uploads
USER node
CMD ["node", "dist/main.js"]
