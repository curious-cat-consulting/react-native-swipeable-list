# react-native-swipeable-list: architecture

This package is a thin coordination layer on top of existing primitives. The
public API is intentionally small; most behavior is delegated to FlashList and
gesture-handler's `ReanimatedSwipeable`.

## Layer map

```
Consumer app
    │
    ▼
SwipeableFlashList  (src/list)          ← FlashList + provider wrapper
    │
    ▼
SwipeableListProvider  (src/context)   ← single-open invariant
    │
    ▼
SwipeableRow  (src/row)            ← ReanimatedSwipeable + registration
    │                                  + commit-on-release (uses src/lib)
    ▼
ReanimatedSwipeable  (gesture-handler)
```

The `src/lib` hooks sit off to the side of this stack: `SwipeableRow` wires them
in to add pull-to-commit, but they aren't a layer the data flows _through_.

**Data flow when a row opens**

1. User swipes a `SwipeableRow`.
2. `onSwipeableWillOpen` fires inside the row.
3. The row calls `context.onRowOpen(id)`, then the consumer's handler.
4. The provider walks its registry and calls `handle.close()` on every other row
   (unless `allowMultipleOpen` is `true`).

**Registration flow on mount**

1. `SwipeableRow` builds a `SwipeableRowHandle` (`{ close }`) from gesture-handler's
   internal ref.
2. It calls `context?.register(id, handle)` in a `useEffect`.
3. The provider stores handles in a `ref` (`Map<string, SwipeableRowHandle>`), not
   in React state.

**Commit-on-release flow (pull to commit)**

1. As the row is overdragged, `useCommitHaptic` (UI thread) tracks whether it's
   past the commit point, buzzes on each crossing, and writes a per-edge
   `committed` latch.
2. `SwipeableRow` runs a second observer pan _simultaneously_ with the
   swipeable's own (`useCommitReleaseGesture`); the library's pan still animates
   the row.
3. On release the observer reads the latch (clearing it), and if committed runs
   the **edge** action's registered callback — the same haptic/`onPress`/close a
   tap would. See [`src/lib/AGENTS.md`](src/lib/AGENTS.md).

## Folder ownership

| Folder                                  | Owns                                                                                                         | Agent notes                                                                                                                                                                                                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`src/list/`](src/list/AGENTS.md)       | `SwipeableFlashList`, `SwipeableFlashListProps<T>`                                                           | Thin FlashList pass-through. Threads `allowMultipleOpen` into the provider. Preserves generic `T` through the ref cast.                                                                                                                                                       |
| [`src/row/`](src/row/AGENTS.md)         | `SwipeableRow`, `SwipeableRowProps`, `SwipeableRowHandle`                                                    | ReanimatedSwipeable pass-through (thin prop surface). Intercepts `onSwipeableWillOpen` for coordination and `simultaneousWithExternalGesture` for the release observer. Owns the commit latches/registry; wires in `src/lib`. Provider is optional (`null` context is valid). |
| [`src/context/`](src/context/AGENTS.md) | `SwipeableListProvider`, `useSwipeableListContext`, context types                                            | Cross-row coordination only. Registry in a ref. No gesture/reanimated imports.                                                                                                                                                                                                |
| [`src/action/`](src/action/AGENTS.md)   | `SwipeActionCircle`, `SwipeActionCircleProps`, `SwipeActionProvider`/`useSwipeActionContext`, `circleTokens` | Convenience action UI (presentation). Reads swipe animation inputs from context; zero animation wiring for the consumer. Edge action registers as the commit-on-release callback. The only layer that touches `expo-symbols`.                                                 |
| [`src/lib/`](src/lib/AGENTS.md)         | `useCommitHaptic`, `useCommitRelease` helpers, `commitTokens`                                                | Internal commit-on-release plumbing (haptics, commit latch, release-observer pan, action registry). Not exported; `SwipeableRow` is the only consumer. Touches `expo-haptics` + worklets.                                                                                     |
| [`src/index.ts`](src/index.ts)          | Public barrel                                                                                                | Single stable import surface for consumers. Internal code imports from source files directly for tree-shaking.                                                                                                                                                                |

Read the folder-level `AGENTS.md` before editing that area — each one documents
local invariants that must not be accidentally broken.

## Public exports (`src/index.ts`)

**Primary (most apps)**

- `SwipeableFlashList`, `SwipeableFlashListProps<T>`
- `SwipeableRow`, `SwipeableRowProps`
- `SwipeableRowHandle`

**Actions (optional convenience UI)**

- `SwipeActionCircle`, `SwipeActionCircleProps`

**Advanced (custom lists)**

- `SwipeableListProvider`, `useSwipeableListContext`
- `SwipeableListContextValue`, `SwipeableListProviderProps`

Do not add exports here without updating the relevant folder `README.md` and,
when applicable, the root `README.md`.

## Cross-cutting invariants

- **Thin prop surfaces.** List and row components keep their _props_ close to the
  primitive they wrap (only `allowMultipleOpen` and the leading/trailing rename).
  Behavior they add — coordination, commit-on-release — is internal, not new props.
- **Coordination lives in `src/context`.** List and row folders consume the
  provider; they do not reimplement single-open logic.
- **Provider is optional.** `useSwipeableListContext()` returns `null` outside a
  provider. Rows must use optional chaining (`context?.…`) and never throw.
- **Registry never becomes state.** Virtualized lists mount/unmount cells
  constantly; storing registration in state would re-render the whole subtree.
- **Refs stay honest.** `SwipeableFlashList` ref → `FlashListRef<T>`. `SwipeableRow`
  ref → `SwipeableRowHandle` (not gesture-handler's `SwipeableMethods`).
- **Intercept, don't replace.** `SwipeableRow` observes `onSwipeableWillOpen` for
  coordination (then always re-invokes the consumer's callback) and merges the
  consumer's `simultaneousWithExternalGesture` with the release observer rather
  than overriding it.

## Where to put new work

| Goal                                  | Where                                                                   |
| ------------------------------------- | ----------------------------------------------------------------------- |
| Change single-open behavior           | `src/context/SwipeableListContext.tsx`                                  |
| New imperative row API                | `src/row/types.ts` + wire through `SwipeableRow.tsx`                    |
| New list-level option                 | `src/list/SwipeableFlashList.tsx` (prefer threading into context)       |
| Change commit/haptic/release behavior | `src/lib` (tune the point in `src/lib/tokens.ts`)                       |
| New public type or export             | Source folder + `src/index.ts` + folder `README.md`                     |
| Mail-style action UI, presets, theme  | Not in list/row/context — keep coordination layers free of presentation |

## Dependencies

- **`@shopify/flash-list`** — list virtualization (`SwipeableFlashList`).
- **`react-native-gesture-handler`** — `ReanimatedSwipeable` (`SwipeableRow`).
- **`react-native-reanimated`** — required by gesture-handler swipeables (action
  render props receive `SharedValue`s); also drives the commit latch / haptic
  reaction in `src/lib`.
- **`react-native-worklets`** — `scheduleOnRN` hops the haptic and commit-action
  calls from the UI thread back to JS (`src/lib`).
- **`expo-haptics`** — the commit/reset haptics (`src/lib`) and the tap haptic
  (`src/action`). Fire-and-forget; a missing-hardware rejection is swallowed.
- **`expo-symbols`** — SF Symbols for `SwipeActionCircle`'s string `icon` (iOS
  only). Confined to `src/action`; the public `icon` prop is typed `string`, so
  consumers who pass a render function instead never depend on `expo-symbols`.

The context layer depends on React only.
