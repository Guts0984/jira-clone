# Hexagonal + Clean Architecture — distilled notes (paraphrased; re-read the sources)

Sources (read 2026-12-09):
- https://alistair.cockburn.us/hexagonal-architecture/
- https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html

## Ports & Adapters (Cockburn)
- **Intent**: the application can be driven equally by users, programs, automated tests or batch scripts,
  and can be developed and tested isolated from its eventual devices and databases.
- **Problem it solves**: business logic leaking into UI code and DB code; layered drawings don't stop it because
  people don't respect the lines.
- **Port**: a purposeful conversation between the app and the outside, expressed as an API defined by that purpose.
- **Adapter**: converts between the port's API and a specific technology. A port can have many adapters
  (HTTP, test harness, batch driver; SQL DB, in-memory fake).
- **Primary/driving** actors start the app doing something (HTTP request, queue message, test).
  **Secondary/driven** actors are called by the app (DB, file storage, queue publisher, clock).
  Tests are just another primary adapter; fakes/mocks are secondary adapters.
- The essential asymmetry is **inside vs outside** — inside code must not leak out. Left/right is a refinement.
- Dependency inversion + dependency injection is what makes driven adapters swappable.
- Number of ports is a matter of taste; a few is usual; a "wrong" number isn't a disaster.
- The six sides mean nothing; the shape just leaves room to draw ports.
- Misunderstandings Cockburn warns about: treating it as just another layering; adding a layer without a way to
  **detect violations** (→ we enforce with dependency-cruiser in CI); obsessing over left/right; writing use
  cases with technology details; equating it with MVC (MVC only has primary-side ports).

## Clean Architecture (Uncle Bob)
- **Dependency Rule**: source code dependencies point only inward. Inner circles don't name anything from
  outer circles, including framework-generated data formats.
- Circles (inner → outer): **Entities** (enterprise rules) → **Use cases** (application rules, orchestrate entities)
  → **Interface adapters** (controllers, presenters, DB conversion) → **Frameworks & drivers** (DB, web framework, glue).
- **Crossing boundaries**: when control flows outward (use case needs to call the DB), the use case calls an
  interface defined in the inner circle and the outer adapter implements it (Dependency Inversion).
- **Data across boundaries**: simple structures/DTOs shaped for the inner circle. Don't pass ORM rows or entities outward/inward.
- Four circles are schematic; more or fewer is fine. The Dependency Rule always applies.

## How the two map onto our folders
| Cockburn | Uncle Bob | Our folder |
|---|---|---|
| inside (application) | entities + use cases | `domain/`, `application/` |
| port | interface at the boundary | `application/ports/in`, `application/ports/out` |
| primary adapter | controller (interface adapters) | `presentation/http`, worker `consumers/`, tests |
| secondary adapter | gateway/repository impl (interface adapters) | `infrastructure/persistence`, `infrastructure/adapters` |
| — | frameworks & drivers | NestJS, TypeORM, BullMQ, Node fs; wiring in `*.module.ts` |

**Khononov (Learning DDD, ch. 8): ports & adapters, hexagonal, onion and clean architecture are the same pattern** —
same components and relationships, different vocabulary (application = service = use case layer; domain = business logic
= core layer). Cockburn stresses the inside/outside asymmetry and ports; Uncle Bob states it as the Dependency Rule.
**DDD is not an architecture**: it is the methodology; its domain model pattern needs ports & adapters so that aggregates
stay ignorant of persistence (ch. 10 decision tree). Treat the assignment's "DDD + Clean + Hexagonal" as: DDD decides
*what* the model is, ports & adapters (a.k.a. clean/hexagonal) decides *how it is wired*.

## Defense answers to prepare
- "Why doesn't domain import NestJS?" → Dependency Rule; framework is an outer-circle detail; domain must be testable
  without it; swapping/upgrading the framework must not touch business rules.
- "How does DI find the adapter?" → interfaces vanish at runtime; a Symbol token is bound in the module
  (`provide/useClass`) and injected with `@Inject(token)`; the module is the composition root.
- "Which abstraction could be removed?" → e.g. separate inbound-port interfaces (use case class is the port),
  per-entity generic repositories, mappers for trivial read models.
