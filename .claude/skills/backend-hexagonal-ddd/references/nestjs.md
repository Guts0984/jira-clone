# NestJS — distilled notes (paraphrased; re-read for the installed version)

Sources (read 2026-12-09):
- https://docs.nestjs.com/fundamentals/injection-scopes
- https://docs.nestjs.com/faq/request-lifecycle
- https://docs.nestjs.com/fundamentals/custom-providers
- https://docs.nestjs.com/techniques/validation
- Also read when relevant: https://docs.nestjs.com/modules , /middleware , /guards , /pipes , /interceptors ,
  /exception-filters , /fundamentals/lifecycle-events (graceful shutdown hooks), /openapi/introduction,
  /standalone-applications (worker), /recipes/async-local-storage

## Scopes
- DEFAULT = singleton for the app lifetime (use this). REQUEST = new instance per request. TRANSIENT = new instance per consumer.
- REQUEST scope **bubbles up** the injection chain: anything that injects a request-scoped provider becomes request-scoped.
  Costs instantiation per request. Docs suggest AsyncLocalStorage for per-request values (current user, tenant) so
  providers stay singletons. → We use ALS for requestId, actor, and the transactional EntityManager.
- Durable providers exist for multi-tenant cases; not needed here.

## Request lifecycle (order)
1. middleware (global → module-bound) 2. guards (global → controller → route)
3. interceptors before (global → controller → route) 4. pipes (global → controller → route; params last→first)
5. controller handler 6. service/use case 7. interceptors after (route → controller → global)
8. exception filters (**route → controller → global** — the only thing not resolved global-first); filters handle only
uncaught exceptions; exceptions thrown in middleware only reach global filters.
→ Our mapping: requestId middleware → auth guard → CSRF guard → logging/timeout interceptor → ValidationPipe →
controller → use case → global DomainError/HTTP filter.

## Custom providers (binding ports)
- `useClass`, `useValue` (fakes in tests), `useFactory` (+ `inject: [...]`), `useExisting` (alias).
- Non-class tokens (string/Symbol) require `@Inject(TOKEN)`. Interfaces can't be tokens (erased at compile time);
  alternative is an abstract class as token.
- Providers are module-private unless exported (export by token).

## Validation
- Global `ValidationPipe` with `whitelist` (strip unknown) + `forbidNonWhitelisted` (reject unknown instead).
- `transform: true` turns payloads into DTO instances and converts primitive params by declared type — the assignment
  asks for **explicit** conversion: use `ParseUUIDPipe` for ids, `@Type(() => Number)` / explicit transforms on query DTOs,
  and keep `enableImplicitConversion` off. Verify option names in the installed class-transformer/Nest version.
- Invalid input → 400 with details; our filter wraps it into the error envelope (`code: VALIDATION_FAILED`, `details`).
