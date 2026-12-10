# Security (OWASP) — distilled notes (paraphrased; re-read the sources)

Sources (read 2026-12-09):
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
- https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
- Also read when relevant: Authentication, Session Management, JSON Web Token for Java (concepts),
  HTTP Headers, Logging, REST Security, Denial of Service cheat sheets.

## Passwords
- Argon2id minimum: m = 19 MiB (19456 KiB), t = 2, p = 1 (equivalent trade-offs listed in the sheet).
- bcrypt only for legacy; work factor ≥ 10; 72-byte input limit. → We use Argon2id.

## CSRF (we use cookie-based auth)
- Stateless recommendation: **signed double-submit** — token = HMAC-SHA-256(server secret, sessionId + random);
  cookie readable by JS (not HttpOnly) + same value sent in a custom header (`X-CSRF-Token`); server recomputes and
  compares in constant time. The naive unsigned double-submit is discouraged (cookie injection from sibling subdomains).
- Custom header requirement also forces a CORS preflight for cross-origin requests; allow only exact origins.
- Fetch Metadata: reject unsafe methods with `Sec-Fetch-Site: cross-site`.
- SameSite (Lax/Strict) is defense in depth only; never change state on GET.
- Origin/Referer check with exact match against configured public origin.
- XSS defeats all of these → CSP + output encoding still matter.

## File upload
- Allowlist extensions; Content-Type header is user-controlled (only a convenience check); verify magic bytes, but not alone.
- Generate the storage name server-side (random), never use the user's filename in paths; if kept for display, sanitize
  and length-limit it.
- Store outside any web root; serve via a handler that maps id → file after an authorization check.
- Enforce max size (Nginx `client_max_body_size` + multer limits). Downloads: `Content-Disposition: attachment`,
  `X-Content-Type-Options: nosniff` (from the HTTP Headers sheet — verify there).

## Tokens & cookies (project model)
- Access token: JWT, ~10–15 min, HttpOnly + Secure (prod) + SameSite=Lax cookie, Path=/ (Path=/ is needed so
  page requests to Next.js carry it and SSR can forward it to the backend).
- Refresh token: opaque random, stored **hashed** in `refresh_sessions`, rotated on every refresh; reuse of an old token
  → revoke the whole session family; HttpOnly cookie with Path=/api/v1/auth.
- Logout revokes server-side. Logs never contain tokens, passwords, cookies.
