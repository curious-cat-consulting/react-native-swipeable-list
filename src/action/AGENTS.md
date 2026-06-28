# `src/action`: swipe action components

This folder owns the **convenience action components** revealed when a row is
swiped open — the buttons consumers would otherwise hand-roll inside a row's
`renderLeadingActions`/`renderTrailingActions`. Currently one component
(`SwipeActionCircle`) plus the context that feeds it its swipe animation inputs.

## Files

- `SwipeActionCircle.tsx`: the 44pt circular SF-Symbol button and its
  `SwipeActionCircleProps`.
- `tokens.ts`: `circleTokens` — the layout magic numbers (size, symbol
  size, label size/gap, lead-in) for `SwipeActionCircle` in one object.
- `SwipeActionContext.tsx`: `SwipeActionProvider` / `useSwipeActionContext` — the
  channel `SwipeableRow` uses to hand each action its `progress`/`index`/`count`,
  plus `registerCommitAction` for the edge action to hook into commit-on-release.

## Mental model

The headline goal of this folder is **zero animation wiring for the consumer**.
A consumer writes only what's unique per action:

```tsx
renderTrailingActions={() => [
  <SwipeActionCircle icon="pencil" onPress={edit} />,
  <SwipeActionCircle icon="trash.fill" onPress={remove} />,
]}
```

`SwipeableRow` does the rest. Its `withActionContext` wrapper (in
`../row/SwipeableRow.tsx`) normalizes the returned action(s) to an array, lays
them out in a row, and wraps each in a `SwipeActionProvider` carrying the swipe
`progress` and that action's `index`/`count` (indexed by reveal order).
`SwipeActionCircle` reads them via `useSwipeActionContext()` and scales across
its slice `[index/count, (index+1)/count]`, producing the iOS "pop pop pop"
stagger.

## Invariants & conventions (please preserve)

- **No swipe-animation props on the public API.** `progress`, `index`, and
  `count` come from context, never props. Don't reintroduce them to
  `SwipeActionCircleProps` — that's the boilerplate this folder exists to remove.
  (This bans _animation_ inputs only. Behavioral conveniences like `noClose` and
  `noHaptic` are fine — they're opt-outs of on-by-default behavior that save
  boilerplate, the same spirit as the rest of the folder.)
- **Behavior flags are `no*` opt-outs, not `*OnPress` enables.** The defaults
  (close + haptic) are the iOS-faithful common case, so the prop is the negative
  (`noClose`, `noHaptic`, both default `false`) and an unset prop gets the default
  behavior. Keep that polarity if you add another tap behavior.
- **Action side effects fire in a fixed order: haptic → `onPress` → close.** The
  haptic goes first so feedback feels immediate; close goes last so it can't
  unmount before `onPress` runs. Each is gated by `!noHaptic` / `!noClose`. The
  close path is `action?.close()` (null standalone); the haptic is fire-and-forget
  with a `.catch(() => {})` so a missing-hardware rejection can't surface as an
  unhandled rejection. Keep that shape if you touch `handlePress`.
- **`handlePress` is the single action path — taps _and_ commits run it.** It's
  wrapped in `useCallback` so the edge action can register it as the row's
  commit-on-release callback (`action.registerCommitAction(handlePress)` in an
  effect, guarded by `action?.isEdgeAction` and returning the unregister for
  cleanup). Don't fork a separate commit path; a committed full-swipe must behave
  exactly like a tap (same haptic/`onPress`/close, same `no*` opt-outs). Only the
  edge action registers — inner actions leave `registerCommitAction` unused.
- **Context is optional.** `useSwipeActionContext()` returns `null` when an
  action is used standalone (outside a `SwipeableRow`); treat that as "render at
  full size," never an error. Mirrors `useSwipeableListContext`'s `null` contract.
- **The stagger math lives in the action.** The provider only carries raw inputs
  (`progress`/`index`/`count`); each action decides how to use them. Keep the
  `interpolate(..., [start, end], [0, 1], CLAMP)` slice logic in the component.
- **Animated styles are worklets.** Read context values inside `useAnimatedStyle`;
  the captured `index`/`count` are plain numbers and `progress` is a shared value.
- **`icon` keeps `expo-symbols` off the consumer's API.** The `icon` prop is
  typed `SwipeActionIconName | (({ tintColor, size }) => ReactNode)` where
  `SwipeActionIconName` is `string | { ios?: string; android?: string; web?: string }`
  — deliberately plain strings, **not** `SymbolViewProps['name']`, so no
  `expo-symbols` type leaks into the public surface. The component renders symbol
  names with `SymbolView` (casting `icon as SymbolViewProps['name']` at that one
  call site) and renders the function case directly. Consumers who pass a render
  function depend on `expo-symbols` nowhere; only this library does, and only for
  the symbol-name path. Don't re-narrow the public icon type to an `expo-symbols`
  type.

## When changing this folder

- New action components belong here, read their animation inputs from
  `useSwipeActionContext()`, and get re-exported from `src/index.ts`.
- If you change what the row must supply, update both `SwipeActionContextValue`
  and `withActionContext` in `../row/SwipeableRow.tsx` together, and this file.
- Normalizing the returned action array and indexing it is the **row's** job
  (`withActionContext`), not this folder's. Keep
  that seam in `src/row`; this folder only consumes the context.
