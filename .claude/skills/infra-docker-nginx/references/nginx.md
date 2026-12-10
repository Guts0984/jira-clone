# Nginx rate limiting — distilled notes (paraphrased; re-read the sources)

Sources (read 2026-12-09):
- https://nginx.org/en/docs/http/ngx_http_limit_req_module.html
- Also read: https://nginx.org/en/docs/http/ngx_http_proxy_module.html , https://nginx.org/en/docs/http/ngx_http_upstream_module.html ,
  https://nginx.org/en/docs/http/ngx_http_core_module.html#client_max_body_size , https://nginx.org/en/docs/varindex.html ($request_id),
  https://hub.docker.com/_/nginx ("Using environment variables in nginx configuration" — templates + envsubst; verify)

## ngx_http_limit_req_module
- Leaky bucket per key: requests are processed at an average rate; excess requests are **delayed** while they fit in
  `burst`, and **rejected** beyond it with `limit_req_status` (default 503 → we set 429).
- `limit_req_zone key zone=name:size rate=rate;` (http context).
  - Empty key values are not counted.
  - `$binary_remote_addr` is preferred over `$remote_addr`: fixed small size (4 bytes IPv4 / 16 bytes IPv6).
  - A state is 128 bytes on 64-bit → 1 MB ≈ 8,000 states; when the zone is full the least-recently-used state is
    evicted, and if still no room the request is rejected.
  - `rate` in r/s or r/m (use r/m below 1 r/s). Variables in `rate` and zone `sync` are **commercial-only**.
- `limit_req zone=name [burst=N] [nodelay | delay=N];` (http/server/location).
  - `nodelay`: requests inside the burst are served immediately instead of being spaced out.
  - `delay=N` (1.15.7+): first N excess requests are served without delay, the rest delayed.
  - Several `limit_req` can apply at once; a level inherits parent `limit_req` only if it defines none itself.
- `limit_req_status code;` (default 503). `limit_req_log_level info|notice|warn|error;` (delays logged one level lower).
- `limit_req_dry_run on;` (1.17.1+): count but don't enforce — handy to tune limits first.
- `$limit_req_status` variable (1.17.6+): PASSED / DELAYED / REJECTED / *_DRY_RUN → add to the access log format.

## Project choices
- Key `$binary_remote_addr` (Nginx is the edge, no trusted proxy in front — decision #5).
- One zone `auth_per_ip:10m`, `rate=${NGINX_AUTH_RATE}` (default `10r/m`), `burst=${NGINX_AUTH_BURST}` (default 5) `nodelay`,
  only on POST login/register/refresh.
- 429 rendered by a named location returning the JSON error envelope + `Retry-After`.
- Access log includes `$request_id` and `$limit_req_status`.
- Test: `for i in $(seq 1 10); do curl -s -o /dev/null -w '%{http_code}\n' -X POST localhost/api/v1/auth/login -H 'content-type: application/json' -d '{}'; done`
  → first (1 + burst) are 4xx from the app (400/401), the rest 429; `/api/v1/projects` unaffected; adding
  `-H 'X-Forwarded-For: 1.2.3.4'` changes nothing.
