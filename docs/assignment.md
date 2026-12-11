# Fullstack Engineering Challenge — Project Management Platform

**Рівень:** Trainee / Junior · **Стек:** Next.js, NestJS, TypeScript · **Термін:** 15–20 робочих днів, узгоджується з ментором.

## 1. Мета

Розробити мініаналог Jira, демонструючи розуміння архітектури, бізнес-інваріантів, інфраструктури та відмовостійкості. AI (Claude тощо) дозволений. Автор відповідає за кожне рішення, повинен уміти пояснити та змінити код без AI. Не оцінюється кількість абстракцій або рядків коду.

## 2. Стек і обмеження

- Frontend: Next.js App Router, TypeScript strict, TanStack Query, React Hook Form, Zod, shadcn/ui; Zustand лише за наявності обґрунтованого глобального UI state.
- Backend: NestJS, PostgreSQL, TypeORM, Redis, BullMQ, OpenAPI, JWT.
- Infrastructure: Docker Compose, Nginx, GitHub Actions, pnpm workspaces (монорепозиторій).
- Backend: DDD (Domain-Driven Design) + Clean Architecture + Hexagonal Architecture (Ports & Adapters) у межах modular monolith. Це взаємодоповнювальні принципи, а не три незалежні набори шарів.
- Frontend: Feature-Sliced Design (FSD), адаптований до App Router.
- Заборонено `synchronize: true` у production, секрети в Git, `any` без пояснення, бізнес-логіку в контролерах та прямі звернення UI до БД.
- Версії залежностей зафіксувати lockfile; використовувати підтримувані стабільні версії.

## 3. Структура репозиторію

```text
apps/
  web/
  api/
  worker/
packages/
  contracts/       # транспортні контракти або згенерований OpenAPI client
  backend-core/    # модулі домену та application, спільні для API/worker за потреби
infra/
  nginx/
  docker/
docs/
  adr/
  architecture.md
  erd.md
  runbook.md
  ai-usage.md
compose.yaml
compose.dev.yaml
.env.example
README.md
pnpm-workspace.yaml
```

Це рекомендований каркас, не вимога створювати порожні пакети. Альтернативи описати в ADR. Frontend не імпортує backend entities, ORM або серверні секрети.

## 4. Бізнес-вимоги

### Identity & Access
- Реєстрація, login, logout, refresh, `/me`. Унікальний нормалізований email, хешування пароля Argon2id або bcrypt.
- Access token короткоживучий, refresh token із ротацією, серверним відкликанням і збереженням хешу. HttpOnly cookies, Secure у production, SameSite та CSRF-захист для cookie-based mutations. Пояснити обрану модель.
- Rate limiting для auth, відсутність токенів/паролів у логах.

### Projects & Membership
- Створення, перегляд, редагування та архівація проєктів; список учасників; додавання зареєстрованих користувачів за email; зміна ролі та видалення учасника.
- Ролі належать конкретному проєкту, а не глобально користувачу.

| Дія | Owner | Admin | Member | Viewer |
|---|---|---|---|---|
| Перегляд | Так | Так | Так | Так |
| Створення/редагування tasks | Так | Так | Так | Ні |
| Коментарі та файли | Так | Так | Так | Ні |
| Керування учасниками | Так | Так* | Ні | Ні |
| Архівація проєкту | Так | Ні | Ні | Ні |
| CSV import | Так | Так | Ні | Ні |

*Admin не може змінювати Owner або призначати Owner/Admin. Owner не може бути видалений; передача ownership — optional. Архівований проєкт доступний для читання, але не для мутацій. Усі перевірки виконуються на backend. Сторонній користувач не має доступу навіть за відомим UUID.

### Tasks
- Title (1–150 символів), description (до 5000), status, priority, assignee, dueDate, version, timestamps.
- Status: TODO → IN_PROGRESS → IN_REVIEW → DONE. Дозволити повернення IN_REVIEW → IN_PROGRESS та DONE → TODO; інші переходи відхиляти з 409.
- Priority: LOW, MEDIUM, HIGH, URGENT. Assignee — лише учасник того самого проєкту. Видалення учасника має зняти його призначення або бути відхилене (обрати й задокументувати).
- CRUD (видалення через soft delete), server-side pagination, search, filters, sorting; стабільний порядок із tie-breaker за ID.
- Optimistic concurrency: клієнт передає version, backend атомарно перевіряє її; конфлікт — 409, без silent overwrite.
- Зміна статусу та audit log — атомарна транзакція.

### Comments, Attachments, Activity
- Коментарі: створення, редагування/видалення власних; Owner/Admin можуть видаляти чужі. Перевіряти належність task до project.
- Файли: upload/download/delete, максимум 10 MiB, дозволені PDF, PNG, JPEG, перевірка типу та розміру, випадкові storage keys, без path traversal. Не публікувати uploads як відкриту статичну директорію. Видалення власником файлу або Owner/Admin.
- Метадані файлів у БД, байти у named volume через storage port. Описати компенсацію при помилці запису БД/файлу та очищення orphan files.
- Activity log: actor, action, entityId, projectId, timestamp, без секретів; immutable через публічний API.

### CSV Import (обов’язковий advanced module)
- CSV UTF-8 з header `title,description,priority`; до 10 000 рядків і 10 MiB. Некоректний рядок пропускається зі звітом; валідні імпортуються як TODO.
- API повертає 202 + importId; worker обробляє асинхронно батчами (наприклад 200–500). Frontend показує прогрес через polling, припиняє його після terminal status.
- Стани: PENDING, PROCESSING, COMPLETED, COMPLETED_WITH_ERRORS, FAILED. Лічильники total, processed, succeeded, failed; звіт із номерами рядків.
- BullMQ retries із backoff для transient failures. Ідемпотентність через unique(importId, rowNumber) або еквівалентну durable схему; повтор job не дублює tasks або counters.
- Зупинка worker посередині імпорту та відновлення — обов’язковий тест. API і worker мають доступ до того самого uploads volume.
- Врахувати неатомарність PostgreSQL + Redis: описати та реалізувати recovery для запису import у БД без enqueue (наприклад reconciliation або transactional outbox). Повторна доставка можлива; exactly-once не обіцяти.
- Перевіряти права при створенні імпорту; визначити поведінку при відкликанні прав або архівації до виконання job.

## 5. Backend Architecture

### 5.1 Strategic DDD

Визначити ubiquitous language, bounded contexts та context map. Початкові контексти: Identity, Project Management (projects, membership, tasks, comments), Imports; Storage — технічний adapter, не обов’язково bounded context. Activity — окрема capability або модуль за обґрунтуванням. Не робити кожну таблицю окремим bounded context.

### 5.2 Tactical DDD + Clean + Hexagonal

```text
project-management/
  domain/
    entities/
    value-objects/
    aggregates/
    events/
    errors/
  application/
    use-cases/
    ports/in/
    ports/out/
  infrastructure/
    persistence/typeorm/
    adapters/
  presentation/http/
    controllers/
    dto/
    mappers/
  project-management.module.ts
```

- Domain: plain TypeScript, без NestJS, TypeORM, Redis, HTTP. Entities мають identity, Value Objects — value equality та інваріанти. Aggregate root контролює consistency boundary. Task і Project можуть бути окремими aggregates; не завантажувати всі tasks у Project.
- Application: orchestration use cases, авторизація, транзакційні межі, outbound ports (repositories, unit of work, storage, queue, clock за потреби). Не залежить від infrastructure.
- Inbound adapters: HTTP controllers та queue consumers; перетворюють transport input на application command. Use case може сам бути inbound port, окремий interface не обов’язковий.
- Outbound adapters: TypeORM repositories, filesystem storage, BullMQ. ORM entities відокремлені від domain entities; mapping explicit.
- Composition root: NestJS modules та DI tokens (interfaces TypeScript не існують у runtime). Wiring зовні; domain не імпортує framework.
- Domain events — лише там, де потрібна бізнес-семантика. Audit log не має залежати від ненадійного fire-and-forget event. CQRS/Event Sourcing не обов’язкові.
- Domain errors не є HTTP exceptions; HTTP adapter мапить їх у 400/403/404/409 тощо.
- Забезпечити архітектурні import boundaries через ESLint або dependency-cruiser та CI.

```mermaid
flowchart LR
 HTTP[HTTP Controller] --> UC[Application Use Case]
 Worker[Queue Consumer] --> UC
 UC --> Domain[Domain Model]
 UC --> Port[Outbound Port]
 Adapter[TypeORM / Storage / Queue Adapter] -. implements .-> Port
 Adapter --> DB[(External System)]
```

### 5.3 Обов’язковий сценарій для захисту

ChangeTaskStatus: DTO validation → authentication → use case → membership authorization → load Task → domain transition → conditional update за version + audit insert в одній транзакції → response mapping → frontend cache update. Пояснити, як transaction-scoped repositories використовують один EntityManager і як уникнути race condition при відкликанні membership. Не робити check-then-update без захисту конкурентного запису.

### 5.4 NestJS

Розібрати DI scopes, module imports/exports, middleware, guards, pipes, interceptors, exception filters, request lifecycle. Global ValidationPipe з whitelist і forbidNonWhitelisted; явне перетворення типів. Структуровані логи з requestId/importId. Не використовувати forwardRef як стандартне вирішення циклів.

## 6. Frontend Architecture — FSD

```text
apps/web/
  app/                      # Next.js routing, layouts, route handlers
    (auth)/login/page.tsx
    (dashboard)/projects/[projectId]/page.tsx
    layout.tsx
  src/
    app/                    # FSD providers, global configuration
    views/                  # FSD Pages layer, перейменований через Next.js Pages Router
      project-details/
    widgets/
      project-board/
      project-sidebar/
    features/
      auth-by-password/
      change-task-status/
      create-task/
      import-tasks/
    entities/
      task/
      project/
      user/
    api/                    # FSD shared layer — без папки shared/
    ui/
    helpers/
    config/
```

- Напрям залежностей: app → views → widgets → features → entities → api/config/ui/helpers (shared-шар, без папки shared/). Шари можуть пропускатися. Slices одного шару не імпортують одна одну; винятки для entities через explicit cross-reference лише за обґрунтуванням. api/config/ui/lib та App не мають звичайних business slices.
- Segments: ui, model, api, helpers (у FSD це lib), config за потреби; без index.ts файлів — модулі імпортуються напряму за шляхом файлу (наприклад `@/ui/button`). Server-only модулі позначаються `import 'server-only'`.
- Next.js route files — тонкі composition entrypoints. Не дублювати бізнес-логіку в app router.
- Server Components за замовчуванням; Client Components для інтерактивності. SSR prefetch + TanStack Query hydration хоча б для project details; QueryClient ізольований на server request. Не кешувати приватні дані між користувачами.
- Server state — TanStack Query; filters/pagination — URL; forms — RHF; local UI — React state; Zustand тільки за потреби. Query keys включають projectId та filters; очищення приватного кешу при logout.
- Optimistic update для зміни статусу: cancel queries, snapshot, update, rollback on error, invalidate після завершення. Обробка 409 з refetch та повідомленням.
- Auth refresh: запобігти паралельним refresh-запитам у межах клієнта; не створювати нескінченні retry. SSR forwarding cookies лише до довіреного backend.
- UI: login/register, projects list, project board/list, task details, members, CSV import progress, activity. Loading/error/empty states, доступність форм, responsive layout. Drag-and-drop optional.
- FSD boundaries (напрямок шарів, без cross-imports між slices) дотримуються на code review; окремий FSD-лінтер не використовується.

## 7. Database

Спроєктувати ERD самостійно: users, refresh_sessions, projects, project_members, tasks, comments, attachments, activity_logs, imports, import_rows (або еквівалент). UUID, timestamptz, foreign keys, unique(project_id,user_id), unique(import_id,row_number), version. Обґрунтувати cascade/restrict/soft delete та індекси під реальні запити. Не дублювати owner без гарантії узгодженості membership.

- Migrations up/down, seed із чотирма ролями та двома проєктами. Запуск migrations окремим one-shot процесом, не кожною реплікою.
- Показати EXPLAIN ANALYZE для списку tasks на seed 10 000+ рядків, до/після індексу; пояснити план та N+1.
- Пояснити isolation levels, optimistic locking, transaction rollback, connection pooling. Тестувати на PostgreSQL, не підміняти SQLite для специфічних гарантій.

## 8. REST API — мінімальний контракт

Префікс `/api/v1`. OpenAPI зі схемами, auth, прикладами помилок. Pagination: `page`, `limit` (max 100), `items`, `total`. Error envelope: `code`, `message`, `requestId`, optional `details`. Не повертати stack traces.

| Method | Path | Призначення |
|---|---|---|
| POST | /auth/register, /auth/login, /auth/refresh, /auth/logout | Auth |
| GET | /auth/me | Current user |
| GET, POST | /projects | List/create |
| GET, PATCH | /projects/:projectId | Details/update/archive |
| GET, POST | /projects/:projectId/members | List/add |
| PATCH, DELETE | /projects/:projectId/members/:userId | Role/remove |
| GET, POST | /projects/:projectId/tasks | Filter/list/create |
| GET, PATCH, DELETE | /projects/:projectId/tasks/:taskId | Details/update/delete |
| PATCH | /projects/:projectId/tasks/:taskId/status | Transition + version |
| GET, POST | /projects/:projectId/tasks/:taskId/comments | List/create |
| PATCH, DELETE | /projects/:projectId/tasks/:taskId/comments/:commentId | Edit/delete |
| GET, POST | /projects/:projectId/tasks/:taskId/attachments | List/upload |
| GET, DELETE | /projects/:projectId/tasks/:taskId/attachments/:attachmentId | Download/delete |
| GET | /projects/:projectId/activity | Audit history |
| POST | /projects/:projectId/imports | 202 enqueue |
| GET | /projects/:projectId/imports/:importId | Progress/report |

Визначити точні DTO, status codes і permissions у OpenAPI. 401 — відсутня/невалідна автентифікація; 403 — недостатня роль; 404 — відсутній ресурс або приховування чужого ресурсу; 409 — конфлікт. Узгодити політику 403/404.

## 9. Docker & Infrastructure

Compose services: `frontend`, `backend`, `worker`, `postgres`, `redis`, `nginx`, `migrate` (one-shot). Named volumes: `postgres_data`, `redis_data`, `uploads_data`. Redis persistence (AOF або обґрунтована альтернатива). Nginx єдиний public entrypoint у production; `/api/` → backend, решта → Next.js. Internal service DNS, окремі networks за потреби; DB/Redis не публікувати назовні у production. Next.js SSR використовує internal API URL, браузер — same-origin `/api`.

- Multi-stage Dockerfiles, .dockerignore, non-root runtime, Next.js standalone output за потреби. Dev override з bind mounts і hot reload; не перекривати container dependencies host node_modules.
- Healthchecks, startup dependencies, runtime reconnect, graceful shutdown worker/API. `depends_on` не гарантує runtime availability.
- Env validation на старті; `.env.example` без реальних секретів; розрізняти build-time NEXT_PUBLIC_* та runtime env.
- GitHub Actions: install frozen lockfile, lint, typecheck, unit/integration/e2e, build images. Реальний cloud deploy optional; не потрібні платні сервіси.
- README: запуск чистого clone, migrations, seed, tests, backup/restore, troubleshooting. Команда `docker compose up --build` має запускати production-like локальне середовище після налаштування env.

### Обов’язкова лабораторна робота

Лише на disposable local environment, не на реальних даних. Зафіксувати команди, очікування, фактичний результат і пояснення в runbook.

1. Створити task та файл, пересоздати backend/PostgreSQL containers; перевірити persistence.
2. Порівняти `docker compose down` і `down -v` (останнє видаляє volumes проєкту; виконувати тільки після backup у тестовому середовищі).
3. `pg_dump` + `pg_restore` у нову БД, перевірити кількість записів; окремо backup uploads. Пояснити, чому DB backup не містить файлів.
4. Діагностувати неправильний DB host `localhost` з backend container; перевірити DNS, ports, logs.
5. Зупинити Redis; перевірити CRUD та import, відновити Redis і reconciliation. Не повертати успішний enqueue, якщо job не прийнято без durable recovery.
6. Kill worker під час імпорту, restart, перевірити відсутність дублікатів і коректність counters.
7. Порівняти single-stage і multi-stage image sizes; пояснити layers/build cache.
8. Запустити дві репліки backend (без конфлікту host ports), перевірити shared storage та auth; пояснити обмеження local volumes на різних hosts.

## 10. Testing & Acceptance Criteria

Unit: domain transitions, Value Objects, membership policy, use cases з fake ports. Integration: PostgreSQL constraints, rollback, concurrency, repositories, Redis/BullMQ recovery. E2E: NestJS HTTP (Supertest), frontend critical flows (Playwright). Тести ізольовані, не залежать від порядку запуску. Coverage — допоміжна метрика, не заміна сценаріїв.

| ID | Acceptance scenario |
|---|---|
| AC01 | Register/login/refresh/logout; старий refresh після ротації не працює |
| AC02 | Viewer не може змінювати task; сторонній не читає чужий project навіть за UUID |
| AC03 | Недозволений status transition не змінює БД |
| AC04 | Два одночасні updates з однаковою version: один успішний, другий 409 |
| AC05 | Примусова помилка audit insert відкочує task update |
| AC06 | Assignee з іншого project відхиляється |
| AC07 | Фільтри зберігаються після reload, SSR не показує чужий кеш |
| AC08 | Optimistic UI rollback при API error, 409 оброблено |
| AC09 | Заборонений файл/oversize відхиляється, чужий download недоступний |
| AC10 | CSV 10 000 рядків із 100 невалідними: 9900 tasks, 100 errors, коректні counters |
| AC11 | Worker restart/retry не дублює tasks; enqueue failure відновлюється |
| AC12 | Container recreation зберігає DB і uploads; backup відновлюється |
| AC13 | Fresh clone запускається за README, CI зелений |
| AC14 | Architecture lint відхиляє заборонений import у domain |
| AC15 | Archived project не допускає mutations; права перевіряються для nested resources |

## 11. Етапи та контрольні точки

| Етап | Результат | Орієнтир |
|---|---|---|
| 1 | ERD, context map, C4 container diagram, FSD map, ADR, API draft | 2 дні |
| 2 | Docker, DB, migrations, seed, CI skeleton | 2 дні |
| 3 | Auth, projects, membership, tasks, domain tests | 4 дні |
| 4 | FSD frontend, SSR, query state, UI | 3 дні |
| 5 | Comments, attachments, audit, import worker | 4 дні |
| 6 | Integration/E2E, failure labs, docs, defense | 3 дні |

Після кожного етапу — PR або демонстрація ментору. Не переходити до генерації всієї системи до review архітектури. Якщо час обмежений, за погодженням скоротити comments/UI polish, але не DDD/FSD, permissions, transactions, Docker та worker recovery.

## 12. Deliverables

- Git repository з історією невеликих осмислених commits, README та `.env.example`.
- `docs/architecture.md`: C4 context/container, bounded contexts, dependency graph, sequence diagrams для login, task transition, import/retry, SSR data flow.
- `docs/erd.md`: ERD, constraints, indexes, delete policy.
- `docs/adr/`: щонайменше 5 ADR: modular monolith, aggregate boundaries, transaction strategy, FSD/SSR/cache, storage/queue reliability. Формат: context, options, decision, consequences.
- `docs/runbook.md`: Docker labs, backup/restore, troubleshooting, фактичні результати.
- `docs/ai-usage.md`: ключові AI-assisted рішення, що перевірено, що виправлено, що не прийнято і чому. Не потрібно зберігати всі prompts.
- OpenAPI, migrations, seed, sample CSV generator, автоматизовані тести та CI.
- Відомі обмеження, security trade-offs і список наступних покращень.

## 13. Захист (60–90 хвилин)

Перші 20 хв — demo та архітектура. Далі питання й live tasks без AI; документація дозволена.

Питання: чим DDD відрізняється від Clean та Hexagonal? Де aggregate boundary і чому? Чому domain не імпортує NestJS? Як DI знаходить adapter? Де проходить транзакція? Чим domain event відрізняється від integration event? Як працює retry/idempotency? Чому Redis не замінює PostgreSQL? Як SSR із cookies працює в Docker? Чим server state відрізняється від client state? Чому FSD feature не імпортує іншу feature? Що станеться при видаленні volume? Як масштабувати систему на кілька hosts? Які abstraction можна прибрати без втрати якості?

Live tasks (ментор обирає 2–3): додати новий status transition з тестом; знайти порушення FSD/domain boundary; діагностувати DB connection; відтворити та виправити 409; пояснити випадково вибраний use case; відновити worker після failure. Не вимагати запам’ятовування синтаксису.

| Критерій | Бали |
|---|---:|
| DDD/Clean/Hexagonal та обґрунтування | 25 |
| FSD/Next.js/data flow | 20 |
| Database, security, correctness | 15 |
| Docker та reliability | 15 |
| Testing та code quality | 10 |
| Самостійний debugging і захист | 15 |
| Разом | 100 |

Рекомендований поріг 70/100; критичні проблеми авторизації, втрати даних або нездатність пояснити основний flow потребують повторного захисту незалежно від балів.

## 14. Матеріали для вивчення

- DDD: https://martinfowler.com/bliki/DomainDrivenDesign.html
- Hexagonal Architecture: https://alistair.cockburn.us/hexagonal-architecture/
- Clean Architecture: https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html
- NestJS: https://docs.nestjs.com/
- TypeORM: https://typeorm.io/
- FSD: https://feature-sliced.design/docs/get-started/overview
- Next.js: https://nextjs.org/docs
- TanStack Query: https://tanstack.com/query/latest/docs/framework/react/overview
- Docker: https://docs.docker.com/
- PostgreSQL: https://www.postgresql.org/docs/
- BullMQ: https://docs.bullmq.io/
- OWASP: https://cheatsheetseries.owasp.org/

## 15. Definition of Done

Проєкт запускається з чистого clone, усі обов’язкові acceptance criteria продемонстровані, тести та CI проходять, архітектурні рішення задокументовані, автор може пояснити код і самостійно внести зміну. Незавершені вимоги явно позначені, а не приховані за mock implementations. Головна мета — розуміння системи, а не формальне відтворення папок або максимальна кількість патернів.
