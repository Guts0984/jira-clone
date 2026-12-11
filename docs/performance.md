# Performance — task list on 10 000 tasks

Measured on the dev stack (PostgreSQL 19), 2026-12-11.

## Data
`pnpm seed` (or in the dev stack `docker compose exec -w /app/apps/api backend node dist/seed.js`) adds
**5 000 tasks to each demo project** (10 000 total) with mixed status (25 % each), priority, assignee (20 % unassigned),
due dates (a third empty) and created times one minute apart. The seed is a single `INSERT … SELECT generate_series`
(`DemoTaskSeeder`); it tops a project up to 5 000 and does nothing on a second run. Demo rows skip the activity log on
purpose — they are fixtures, not user actions. `ANALYZE tasks` was run after seeding.

## How it was measured
Each query ran with `EXPLAIN (ANALYZE, BUFFERS)` twice:
- **before** — inside `BEGIN; DROP INDEX tasks_newest, tasks_by_status, tasks_by_assignee; … ROLLBACK;`, i.e. the table
  without the list indexes;
- **after** — with the indexes from migration `Tasks1797000000000` (B8):

```sql
CREATE INDEX tasks_newest     ON tasks (project_id, created_at DESC, id DESC) WHERE deleted_at IS NULL;
CREATE INDEX tasks_by_status  ON tasks (project_id, status, created_at DESC, id DESC) WHERE deleted_at IS NULL;
CREATE INDEX tasks_by_assignee ON tasks (project_id, assignee_id) WHERE deleted_at IS NULL AND assignee_id IS NOT NULL;
```

## Results (one project = 5 000 tasks, page of 20)

| Query (what the API runs) | Before | After | Plan after |
|---|---|---|---|
| Q1 default list `ORDER BY created_at DESC, id DESC` + assignee joins | 3.28 ms | **0.12 ms** | Index Scan `tasks_newest`, stops after 20 rows |
| Q2 board column `status = ANY('{TODO}')` | 1.01 ms | **0.04 ms** | Index Scan `tasks_newest` + filter |
| Q3 `count(*)` for that column | 0.79 ms | **0.32 ms** | Bitmap Index Scan `tasks_by_status` |
| Q4 search `ILIKE '%billing%'` (624 matches) | 3.61 ms | **0.14 ms** | Index Scan `tasks_newest` + filter |
| Q4b search with no match | — | 4.22 ms | Seq Scan, reads all 5 000 rows |
| Q5 unassigned (`assignee_id IS NULL`) | 0.72 ms | **0.02 ms** | Index Scan `tasks_newest` + filter |
| Q6 sort by priority | 1.57 ms | 1.64 ms | Seq Scan + top-N heapsort (no index) |

### Q1 before (no index): read every task of the project, sort, keep 20
```
 Limit  (cost=497.85..497.90 rows=20 width=122) (actual time=3.212..3.220 rows=20.00 loops=1)
   Buffers: shared hit=190
   ->  Sort  (cost=497.85..510.35 rows=5000 width=122) (actual time=3.211..3.217 rows=20.00 loops=1)
         Sort Key: t.created_at DESC, t.id DESC
         Sort Method: top-N heapsort  Memory: 27kB
         Buffers: shared hit=190
         ->  Hash Left Join  (cost=22.74..364.80 rows=5000 width=122) (actual time=0.042..2.156 rows=5000.00 loops=1)
               Hash Cond: (t.assignee_id = m.user_id)
               Buffers: shared hit=184
               ->  Hash Left Join  (cost=21.48..341.69 rows=5000 width=137) (actual time=0.028..1.560 rows=5000.00 loops=1)
                     Hash Cond: (t.assignee_id = u.id)
                     Buffers: shared hit=183
                     ->  Seq Scan on tasks t  (cost=0.00..307.00 rows=5000 width=105) (actual time=0.007..0.900 rows=5000.00 loops=1)
                           Filter: ((deleted_at IS NULL) AND (project_id = 'b748c6d6-e361-471f-9688-6b9a1bd65944'::uuid))
                           Rows Removed by Filter: 5000
                           Buffers: shared hit=182
                     ->  Hash  (cost=15.10..15.10 rows=510 width=48) (actual time=0.013..0.014 rows=27.00 loops=1)
                           Buckets: 1024  Batches: 1  Memory Usage: 10kB
                           Buffers: shared hit=1
                           ->  Seq Scan on users u  (cost=0.00..15.10 rows=510 width=48) (actual time=0.006..0.007 rows=27.00 loops=1)
                                 Buffers: shared hit=1
               ->  Hash  (cost=1.21..1.21 rows=4 width=32) (actual time=0.006..0.006 rows=4.00 loops=1)
                     Buckets: 1024  Batches: 1  Memory Usage: 9kB
                     Buffers: shared hit=1
                     ->  Seq Scan on project_members m  (cost=0.00..1.21 rows=4 width=32) (actual time=0.003..0.004 rows=4.00 loops=1)
                           Filter: (project_id = 'b748c6d6-e361-471f-9688-6b9a1bd65944'::uuid)
                           Rows Removed by Filter: 13
                           Buffers: shared hit=1
 Planning:
   Buffers: shared hit=265
 Planning Time: 0.526 ms
 Execution Time: 3.275 ms
```

### Q1 after: walk the index in the right order, stop at 20
```
 Limit  (cost=0.44..5.76 rows=20 width=122) (actual time=0.038..0.063 rows=20.00 loops=1)
   Buffers: shared hit=8
   ->  Nested Loop Left Join  (cost=0.44..1329.20 rows=5000 width=122) (actual time=0.037..0.060 rows=20.00 loops=1)
         Join Filter: (m.user_id = t.assignee_id)
         Rows Removed by Join Filter: 35
         Buffers: shared hit=8
         ->  Nested Loop Left Join  (cost=0.44..1056.20 rows=5000 width=137) (actual time=0.026..0.043 rows=20.00 loops=1)
               Buffers: shared hit=7
               ->  Index Scan using tasks_newest on tasks t  (cost=0.29..930.63 rows=5000 width=105) (actual time=0.013..0.016 rows=20.00 loops=1)
                     Index Cond: (project_id = 'b748c6d6-e361-471f-9688-6b9a1bd65944'::uuid)
                     Index Searches: 1
                     Buffers: shared hit=3
               ->  Memoize  (cost=0.16..0.18 rows=1 width=48) (actual time=0.001..0.001 rows=0.75 loops=20)
                     Cache Key: t.assignee_id
                     Cache Mode: logical
                     Estimates: capacity=3 distinct keys=3 lookups=5000 hit percent=99.94%
                     Hits: 16  Misses: 4  Evictions: 0  Overflows: 0  Memory Usage: 1kB
                     Buffers: shared hit=4
                     ->  Index Scan using users_pkey on users u  (cost=0.15..0.17 rows=1 width=48) (actual time=0.003..0.003 rows=0.75 loops=4)
                           Index Cond: (id = t.assignee_id)
                           Index Searches: 3
                           Buffers: shared hit=4
         ->  Materialize  (cost=0.00..1.23 rows=4 width=32) (actual time=0.000..0.001 rows=2.50 loops=20)
               Storage: Memory  Maximum Storage: 17kB
               Buffers: shared hit=1
               ->  Seq Scan on project_members m  (cost=0.00..1.21 rows=4 width=32) (actual time=0.006..0.006 rows=4.00 loops=1)
                     Filter: (project_id = 'b748c6d6-e361-471f-9688-6b9a1bd65944'::uuid)
                     Rows Removed by Filter: 13
                     Buffers: shared hit=1
 Planning:
   Buffers: shared hit=334
 Planning Time: 0.715 ms
 Execution Time: 0.118 ms
```

## What the plans say
- **The index matches filter + sort + soft delete.** `tasks_newest` is `(project_id, created_at DESC, id DESC)
  WHERE deleted_at IS NULL`: the same columns, in the same direction, as `WHERE project_id = $1 AND deleted_at IS NULL
  ORDER BY created_at DESC, id DESC`. PostgreSQL reads the first 20 entries and stops (`rows=20` on the Index Scan,
  8 buffers instead of 190). Without it, it reads all 5 000 rows and sorts them (top-N heapsort).
- **`id` in the index** makes the tie-breaker free: the stable order from B9 needs no extra sort step.
- **Board columns** use `tasks_newest` too: a quarter of the rows are TODO, so walking the newest-first index finds 20 of
  them almost at once. `tasks_by_status` is used for the per-column `count(*)`.
- **Search stays `ILIKE`** (B9 open question): even the worst case — a word that matches nothing, so every row is read —
  takes 4 ms for 5 000 tasks. `pg_trgm` would add an extension and a large index for no visible gain at this size.
  Revisit if a project grows past ~100 000 tasks.
- **Other sorts** (priority, title, due date) scan and sort the project's rows: ~1.6 ms. An index per sort option is not
  worth it at this size.

**Decision:** no new index migration. The three indexes added in B8 are confirmed by the measurement; Q6-style sorts
and full-text search don't need one at 10 000 tasks.

## N+1: assignee names
The naive way to show "assignee: Mia Member" on each card is to load the page of tasks, then ask for each task's
assignee — 1 query for the list + 20 queries for names = **N+1 queries**, and 21 round trips to the database for one
page.

The list query avoids it with joins in the same statement (`typeorm-task-queries.ts`):

```sql
FROM tasks t
LEFT JOIN users u ON u.id = t.assignee_id
LEFT JOIN project_members m ON m.project_id = t.project_id AND m.user_id = t.assignee_id
```

`users` gives `displayName`, `project_members` gives `isMember` (false = former member, #36). The plan above shows the
cost: a `Memoize` on the users lookup (16 cache hits, 4 index lookups for 20 tasks) — one query, 0.12 ms.

## Reproduce
```bash
docker compose exec -T postgres psql -U app -d app -c "ANALYZE tasks"
docker compose exec -T postgres psql -U app -d app -c "EXPLAIN (ANALYZE, BUFFERS) SELECT … LIMIT 20"
```
