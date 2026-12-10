# Next.js — distilled notes (paraphrased; re-read for the installed version)

Sources (read 2026-12-09; docs index: https://nextjs.org/docs/llms.txt):
- https://nextjs.org/docs/app/api-reference/file-conventions/proxy
- https://nextjs.org/docs/app/api-reference/config/next-config-js/output
- Also read when relevant: /docs/app/guides/data-security , /docs/app/guides/environment-variables ,
  /docs/app/api-reference/functions/cookies , /docs/app/getting-started/server-and-client-components ,
  /docs/app/guides/self-hosting , https://github.com/vercel/next.js/tree/canary/examples/with-docker

## Proxy (formerly middleware)
- Since v16 the `middleware` file convention is deprecated and renamed **`proxy.ts`** (export `proxy` or default),
  placed at the root next to `app/` (or in `src` if `app` is there). Runs before routes render, Node.js runtime by default.
- Without a `matcher` it runs for every request including static assets → always use a matcher excluding
  `_next/static`, `_next/image`, favicon, and our `/api`.
- Next's own docs recommend Proxy only as a last resort, and to verify auth inside each Server Function rather than
  relying on Proxy. → We use it only for an optimistic "no access cookie → redirect to /login"; the backend is the
  authority (every API call is checked).

## Standalone output (Docker)
- `output: 'standalone'` produces `.next/standalone` with a minimal `server.js` and only the traced `node_modules`.
- `public/` and `.next/static` are NOT copied automatically — copy them into the image.
- `PORT` / `HOSTNAME` env vars control the listener (use `HOSTNAME=0.0.0.0` in containers).
- Monorepo: set `outputFileTracingRoot` to the repo root so workspace packages are traced.
- `.env`/`.env.production` loaded at build are copied into standalone as defaults → keep secrets out of the build
  context (`.dockerignore`), pass them at runtime.
- `NEXT_PUBLIC_*` values are inlined at build time; everything else is read at runtime.
