# DDD — Fowler bliki overview (paraphrased; re-read the sources)

> Short overview pages from the assignment's reading list. **The primary DDD reference is
> `learning-ddd-khononov.md`** (the book); where they differ in depth, follow the book.

Sources (read 2026-12-09):
- https://martinfowler.com/bliki/DomainDrivenDesign.html
- https://martinfowler.com/bliki/UbiquitousLanguage.html
- https://martinfowler.com/bliki/BoundedContext.html
- https://martinfowler.com/bliki/EvansClassification.html
- https://martinfowler.com/bliki/DDD_Aggregate.html

## Core idea
- Development is centred on a domain model that captures the domain's processes and rules; it pays off
  mainly where the logic is complex. The model lives in the code and evolves with the product, it is not
  only a diagram drawn up front.
- Fowler calls **strategic design** — splitting a big domain into bounded contexts and mapping their
  relations — a key part of DDD. The ideas are not tied to OOP.

## Ubiquitous language
- Developers and domain experts share one precise vocabulary, and the same words appear in the code.
  Software doesn't tolerate ambiguity, so the vocabulary must be rigorous.
- The language changes as understanding grows → rename code when the language changes.
- Project action: glossary + behaviour scenarios in `docs/ubiquitous-language.md` (rules: book ch. 2).

## Bounded context
- Instead of one big unified model, divide into contexts, each with an internally consistent model, and make
  the relationships explicit. The same word may mean different things in different contexts (polysemes),
  and integration maps between them.
- A **context map** shows the relationships between contexts.
- Boundaries usually follow where the language changes; representation differences and team history can also force one.
- Project action: Identity ("User", "Session"), Project Management ("Member" = a user *in a project with a role*),
  Imports ("Import", "Import Row"). "User" in Identity vs "Member" in PM is the polyseme example for the defense.
  Do not turn every table into a context.

## Building blocks (Evans classification)
- **Entity**: has identity that persists over time and across representations.
- **Value object**: defined only by its attribute values; equal when values are equal; should be immutable.
- **Service**: a standalone domain operation that doesn't naturally belong to one entity.

## Aggregate
- A cluster of objects treated as one unit, with one **root** that keeps the whole cluster consistent.
- Outside code holds references only to the root.
- Aggregates are the unit of loading and saving; a transaction should not span multiple aggregates.
- Project action: see `learning-ddd-khononov.md` ch. 6 and the backend SKILL §2 — Project (with its members), Task,
  Comment, Attachment, Import are aggregates referenced by ID; one aggregate per transaction with documented exceptions.

## Further reading named by Fowler
Evans, *Domain-Driven Design* (2003); Vernon, *Implementing Domain-Driven Design* (2013) — best on context maps.
