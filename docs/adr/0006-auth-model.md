# ADR 0006 — Authentication model

**Status:** accepted · 2026-12-10 · decisions #5–#7, #46, #47, #52, #59, #62, #63, #65, #69, #70

## Context
The assignment (§4): register, login, logout, refresh, `/me`; unique normalised email; Argon2id or bcrypt; short access
token; refresh with rotation, server-side revocation and stored hash; HttpOnly cookies, Secure in production, SameSite +
CSRF protection; auth rate limiting; no tokens or passwords in logs; "explain the chosen model". Identity is a
**generic** subdomain (#41): use proven algorithms, don't invent.

## Options
- **Token storage in the browser:** `localStorage` + `Authorization` header (readable by any XSS, no CSRF) vs
  **HttpOnly cookies** (not readable by JS, needs CSRF protection).
- **CSRF:** SameSite only vs synchroniser token (server state) vs **signed double-submit** + Origin + Fetch Metadata.
- **Throttle store:** Redis vs PostgreSQL.

## Decision
- **Cookies (#65):** short-lived signed access token (~15 min, Path `/`, so server rendering can forward it); opaque
  refresh secret (~7 days, Path `/api/v1/auth`), stored **only hashed**; both HttpOnly, SameSite=Lax, Secure in
  production.
- **Rotation (#47):** each refresh ends the old Session and creates a new one; using an old refresh again ends **all**
  of that User's sessions. Logout ends the session server-side.
- **CSRF (#69):** `csrf_token` cookie = HMAC(server secret, session id + random), readable by JS, echoed in
  `X-CSRF-Token` on every unsafe request; exact `Origin` check and reject `Sec-Fetch-Site: cross-site`. Register, login
  and refresh have no session yet → Origin + Fetch Metadata only.
- **Passwords:** Argon2id, 19 MiB, t=2, p=1 (#70); 15–128 characters, no composition rules (#62), no breached-password check (#85).
- **Throttling, two layers:** Nginx per IP on login/register/refresh (#5, #7); temporary lock per **email** in
  PostgreSQL (#6, #52). Unknown emails are locked too, so the lock reveals nothing; works with Redis down.
- **What reveals an account:** login never (same `INVALID_CREDENTIALS`); register does (`EMAIL_TAKEN`), unavoidable
  without e-mail confirmation (#63).
- **Register logs in** (#59). **Logging:** a redaction list removes cookies, `Authorization`, passwords and tokens.

## Consequences
- + XSS can't read tokens; stolen refresh secrets are detected on reuse.
- + Backend is the only authority. The Next.js proxy only redirects optimistically.
- − Every unsafe request needs the CSRF header (the shared API client adds it).
- − Cookies tie the API to the web app's origin; a third-party client would need another scheme.
