# TanStack Query — distilled notes (paraphrased; check the installed major/minor version)

Sources (read 2026-12-09):
- https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr
- https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates
- Also: https://tanstack.com/query/latest/docs/framework/react/guides/query-keys ,
  /guides/query-invalidation , /reference/useQuery (refetchInterval)

Note: the current docs show newer API names (e.g. `queryClient.query(...)`, an `environmentManager.isServer()` helper)
alongside the classic `prefetchQuery`/`isServer`. Use whatever the **installed** version documents.

## App Router SSR pattern
- `makeQueryClient()` sets a default `staleTime` (~60 s) so the client doesn't refetch immediately after SSR.
- `getQueryClient()`: on the server → a **new client per request**; in the browser → one module-level singleton
  (so a suspended first render doesn't lose it).
- A client `Providers` component wraps the app in `QueryClientProvider`.
- Server Component: get the per-request client, await the prefetch (errors swallowed), render
  `<HydrationBoundary state={dehydrate(qc)}>` around Client Components that call `useQuery` with the **same key**.
- Several HydrationBoundaries are fine; sequential awaits create waterfalls.
- Streaming variant: don't await, dehydrate pending queries (`shouldDehydrateQuery` includes `pending`), use `useSuspenseQuery`.
- Don't render fetched data directly in the Server Component and also in the client — they can drift; treat the server
  as a prefetch location.
- Don't fetch through Server Actions in a `queryFn`; Server Actions are for mutations.

## Optimistic updates (cache variant — we need it, several components show task status)
1. `onMutate`: `cancelQueries(key)` → `getQueryData(key)` snapshot → `setQueryData(key, optimistic)` → return `{ previous }`.
2. `onError`: restore `previous` with `setQueryData`.
3. `onSettled`: `invalidateQueries(key)` and return the promise so the mutation stays pending until refetch ends.
- v5 callbacks receive a trailing `context` argument (`context.client` = QueryClient); the value returned from
  `onMutate` arrives as `onMutateResult` in `onError`/`onSettled`. Check exact signatures in the installed version.
- If only one component shows the pending value, rendering from `mutation.variables` is simpler (no rollback).
