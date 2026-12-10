# Docker & Compose — distilled notes (paraphrased; re-read the sources)

Sources (read 2026-12-09):
- https://docs.docker.com/compose/how-tos/startup-order/
- https://nextjs.org/docs/app/api-reference/config/next-config-js/output (standalone)
- https://docs.bullmq.io/guide/going-to-production (Redis settings)
- Also read: https://docs.docker.com/build/building/multi-stage/ , https://docs.docker.com/build/cache/ ,
  https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/ , https://docs.docker.com/engine/storage/volumes/ ,
  https://docs.docker.com/reference/cli/docker/compose/down/ , https://docs.docker.com/compose/how-tos/networking/ ,
  https://pnpm.io/docker , https://hub.docker.com/_/postgres , https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/

## Startup order
- `depends_on` orders start/stop. Without conditions Compose waits only for the container to be **running**, not ready.
- Conditions: `service_started`, `service_healthy` (needs a `healthcheck`), `service_completed_successfully` (one-shot jobs
  like `migrate`).
- `restart: true` under a dependency restarts the dependent service when the dependency is restarted by Compose.
- Docs' Postgres example: `pg_isready` healthcheck (interval 10s, retries 5, start_period 30s, timeout 10s).
- Readiness at start ≠ availability later → apps must reconnect at runtime.

## Volumes & lab facts to verify in the lab, not assume
- Named volumes survive `docker compose down`; `docker compose down -v` removes the project's named volumes.
- A `pg_dump` contains database rows only; uploaded file bytes live in `uploads_data` → back it up separately
  (e.g. `docker run --rm -v <project>_uploads_data:/data -v $PWD:/backup alpine tar czf /backup/uploads.tgz -C /data .`).
- Local named volumes exist on one host only; replicas on several hosts need shared storage (NFS/S3-like) — the storage
  port makes swapping the adapter possible.

## Images
- Multi-stage: build tools stay in builder stages; runtime stage has only output + prod deps → smaller image, smaller attack surface.
- Order layers from least to most frequently changing (lockfile before sources) to maximize cache hits.
- Run as non-root; exec-form CMD so SIGTERM reaches Node.
