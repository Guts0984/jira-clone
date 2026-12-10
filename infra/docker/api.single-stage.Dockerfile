# syntax=docker/dockerfile:1
# ============================================================================================
# LAB ONLY (runbook lab 7). Deliberately naive: never use this image for anything real.
#   docker build -f infra/docker/api.single-stage.Dockerfile -t jira-api-naive .
# What is wrong with it, on purpose (compare with api.Dockerfile):
#   1. Full Node image + build tools + dev dependencies + sources all stay in the final image (huge).
#   2. "COPY . ." comes before the install: any source change invalidates the dependency layer.
#   3. Runs as root.
#   4. No health check; shell-form CMD runs through "sh -c", so SIGTERM may not reach Node.
# ============================================================================================
FROM node:24.18.0
RUN npm install -g pnpm@12.28.0
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter "@app/api..." build
EXPOSE 3000
CMD pnpm --filter @app/api start
