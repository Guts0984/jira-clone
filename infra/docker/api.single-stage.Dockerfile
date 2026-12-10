# syntax=docker/dockerfile:1
# LAB ONLY (runbook lab 7): deliberately bad image (huge, root, no layer cache). Never use for real.
FROM node:24.18.0
RUN npm install -g pnpm@12.28.0
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter "@app/api..." build
EXPOSE 3000
CMD pnpm --filter @app/api start
