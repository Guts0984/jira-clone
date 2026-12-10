---
name: subpart-workflow
description: Use when starting, continuing or finishing a plan subpart in this repo ("next", "continue", "start B4", "approved", review fixes). Defines read-docs → implement → verify → explain → STOP for review.
---

# Subpart workflow

Each plan subpart ends with a hard stop for the user's code review. Changes stay uncommitted.

## 1. Pick the subpart

1. Open `docs/plans/README.md` → "Execution order". The current subpart is the first one with `[ ]`,
   unless the user named one.
2. `git status`:
   - Not clean and some subpart is `[~]` → it is still in review. Ask: "B4 is awaiting review —
     do you have change requests, or have you committed it?" Do not start new work.
   - Clean and previous subpart is `[~]` → mark it `[x]` in its plan file and in the README order list.
3. Read the subpart block in its plan file completely, including "Out of scope".
4. Check its dependencies (listed in "Depends on") are `[x]`.

## 2. Read before writing

1. Re-fetch every URL in "Read first" with WebFetch. If a page moved, search the same site for it.
2. Read the relevant skill reference notes (`backend-hexagonal-ddd`, `frontend-fsd-nextjs`,
   `infra-docker-nginx`). For any backend or design subpart, read the book chapters it names in
   `learning-ddd-khononov.md` (and in `docs/books/learning-ddd.pdf` if the author placed the book there).
   Use names from `docs/ubiquitous-language.md`; if a needed term is missing, ask before inventing one.
3. Check installed package versions (`pnpm list <pkg>`) and read the docs for that version when the API
   is version-sensitive (Next.js, TanStack Query, NestJS, TypeORM, BullMQ, Steiger).
4. If the docs disagree with the plan or with `docs/assignment.md`, stop and ask the user with options.
   Record the answer in `docs/decisions.md` (one short line, newest at the bottom of its section).

## 3. Implement

- Stay inside the subpart's scope. Anything extra goes into the review note under "Follow-ups".
- Small, readable code. No speculative abstractions. Prefer fewer files that are easy to explain.
- Tests are part of the subpart, not a later task: unit tests for domain/use cases, integration
  tests for persistence and transactions, e2e where the subpart's "Done when" says so.
- Architecture lint must stay green (once I6 exists).

## 4. Verify

Run, in this order, and paste the real output summary into the review note:
`pnpm lint`, `pnpm typecheck`, relevant `pnpm test*`, and every command in "Done when".
For Docker subparts run the compose commands too. A failing check means the subpart is not done:
fix it or mark the subpart `[!]` with the reason and ask the user.

## 5. Explain — `docs/review-notes/<ID>.md`

Use this template; keep it short and concrete:

```md
# <ID> — <title>

## What changed
- file/path — one line each (group by folder)

## Why this way
- decision → reason → source (doc link or book chapter, e.g. "Khononov ch. 6, aggregate as transaction boundary")
- alternatives considered and why not

## How it works (flow)
Short step list or a small mermaid diagram of the main flow.

## How to change it without AI
- "To add a new status transition: edit X, add test in Y, run Z."

## Verification
- commands run + result summary

## Check during review
- the 3–6 places most worth your attention (risky logic, security, transactions)

## Defense questions you should be able to answer
- 3–5 questions tied to this subpart

## Follow-ups / open questions
```

Also append one entry to `docs/ai-usage.md`:
`## <ID>` → what AI produced, what was verified and how, what was corrected, what was rejected and why.

## 6. Stop

1. Set the subpart status to `[~]` in its plan file and in the README order list.
2. Reply to the user with: subpart ID + title, 3–5 bullet summary, the review-note path, and
   "Waiting for your review. Commit when happy, then say `next`."
3. Do nothing else until the user answers.

## Review fixes

When the user sends change requests: apply them within the same subpart, re-run verification,
update the review note (add a "Review round N" section), keep status `[~]`, stop again.
