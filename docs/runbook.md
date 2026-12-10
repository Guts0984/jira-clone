# Runbook — Docker failure labs

Every lab runs only on a disposable local stack (`docker compose up --build`), never on real data.
Format per lab: goal · commands · expected · actual output (pasted) · explanation. Labs 1–8 come from the
assignment and are written in Q3.

## Lab 9 — Nginx per-IP auth rate limit

**Status:** stub (I4). Actual output and explanation are filled in during Q3.

**Goal:** show that login/register/refresh are limited per client IP at the edge, that the limit can't be bypassed
with forged headers or path variants, and that other routes are not affected.

**Commands:**
```sh
cp .env.example .env            # NGINX_AUTH_RATE=10r/m, NGINX_AUTH_BURST=5
docker compose up --build -d
scripts/check-rate-limit.sh     # or: scripts/check-rate-limit.sh http://localhost:8080
docker compose logs nginx | grep -E 'limiting requests|rl=REJECTED'
```

**Expected:**
- At most `1 + NGINX_AUTH_BURST` POSTs pass, then `429` with
  `{"code":"RATE_LIMITED","message":"…","requestId":"…"}`, `Content-Type: application/json`, `Retry-After`.
- Still 429 with a forged `X-Forwarded-For` / `X-Real-IP`, with `/auth/LOGIN`, with `/auth/login/`, and on
  register/refresh (one bucket per IP for all three).
- `GET /api/v1/auth/login` and `/api/v1/health/live` are not limited.
- Nginx error log: `limiting requests` at `warn`; access log: `rl=REJECTED`.

**Actual:** _(Q3)_

**Explanation:** _(Q3)_ Key points: the key is `$binary_remote_addr` (the TCP peer, which a client can't forge);
non-POST requests get an empty key and are not counted; the counter lives in one Nginx instance's shared memory,
so several Nginx hosts would count separately.
