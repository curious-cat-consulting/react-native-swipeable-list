# `src/context`: swipeable list coordination

This folder owns the **cross-row coordination layer** for the swipeable list. It
is intentionally tiny and side-effect free; treat it as the source of truth for
the "only one row open at a time" invariant.

## Files

- `SwipeableListContext.tsx`: the React context, its provider, and the consumer
  hook. Nothing else belongs here.

## Mental model

A `SwipeableFlashList` renders a `SwipeableListProvider` around its rows. Each
`SwipeableRow`:

1. On mount, calls `register(id, handle)` and keeps the returned unregister
   callback for cleanup.
2. As it starts opening, calls `onRowOpen(id)`.

The provider's only job is to enforce the single-open invariant: when a row
reports that it is opening and `allowMultipleOpen` is `false`, the provider walks
the registry and calls `handle.close()` on every _other_ row.

## Invariants & conventions (please preserve)

- **The row registry lives in a `ref`, never in state.** Registration churns on
  every cell mount/unmount as the list recycles rows; routing that through state
  would re-render the provider and its entire subtree. Do not "fix" this by
  lifting it into `useState`.
- **The context value is memoized.** `value` is wrapped in `useMemo` and the
  callbacks in `useCallback` so consumers don't re-render when unrelated parents
  do. Keep the dependency arrays honest if you add fields.
- **`useSwipeableListContext()` returns `null` outside a provider.** This is a
  supported case: `SwipeableRow` can be used standalone with no coordination.
  Callers must treat `null` as "no coordination," not as an error. Do not throw.
- **`allowMultipleOpen` short-circuits `onRowOpen`.** When multiple-open is
  enabled, `onRowOpen` is a deliberate no-op. Keep that early return.
- **No imperative side effects beyond `handle.close()`.** This layer coordinates;
  it does not animate, measure, or touch gesture state. That belongs in the row.

## When changing this folder

- New coordination behavior should be expressed as additions to
  `SwipeableListContextValue`, exported from `src/index.ts`, and documented in
  the JSDoc here.
- Anything added to the context value must stay in the `useMemo` dependency list.
- If you change the public shape, update `src/index.ts` re-exports and this
  folder's `README.md`.
- Keep `react-native` / gesture / reanimated imports out of this file; it stays
  platform-agnostic and trivially testable.
