# `src/lib`: commit-on-release hooks

This folder owns the **pull-to-commit** plumbing — the iOS Mail "full swipe"
where overdragging a row past its commit point and releasing fires the edge
action, with a confirming haptic out and a lighter reset haptic on the way back.
It is internal: `SwipeableRow` is the sole consumer and nothing here is exported
from `src/index.ts`.

## Files

- `useCommitHaptic.ts`: `isCommitted` (pure worklet: is `progress` past the
  commit point for a given action `count`?) and `useCommitHaptic` (the
  `useAnimatedReaction` that fires the haptics and writes the commit latch).
- `useCommitRelease.ts`: everything for the _fire_ half — the commit-action
  registry, the latch worklets, the simultaneous-gesture merge, and the
  `useCommitReleaseGesture` hook that builds the release-observer pan.
- `tokens.ts`: `commitTokens` — the commit-point `threshold`. Owned here so the
  hooks don't import from `src/row`.

## Mental model

Two hooks, one per half of the feature, communicating through a per-edge
`SharedValue<boolean>` latch the **row** owns:

1. **Buzz + latch (`useCommitHaptic`).** A `useAnimatedReaction` on the UI thread
   tracks `isCommitted(progress.value, count)`. On the `false→true` edge it
   schedules a **medium** haptic; on `true→false` a **lighter** reset haptic; and
   every run it writes the boolean into `committedValue`. Edge-triggered so a
   finger hovering at the threshold can't machine-gun the haptic. `wasCommitted`
   is `null` on first run, so neither edge fires on mount.
2. **Fire (`useCommitReleaseGesture`).** Builds a pan with gesture-handler v3's
   `usePanGesture` hook that runs _simultaneously_ with the swipeable's own pan
   (the row passes it via `simultaneousWith` and wraps the swipeable in a
   `GestureDetector`). Its `onDeactivate` worklet calls `takeCommittedEdge`, which
   reads the two latches, returns the committed edge, and clears it; if an edge
   came back, it `scheduleOnRN(runCommitAction, edge)` to run the action on JS.
   `onFinalize` calls `resetCommittedEdges` to disarm both latches. (Must be a v3
   gesture, not the legacy `Gesture.Pan()` builder — see `README.md`.)

The action's actual `onPress` is reached through the **commit-action registry**:
the edge `SwipeActionCircle` registers its run-callback (via `registerCommitAction`
on the action context); `runCommitAction(edge)` looks it up and invokes it.

## Why this lives outside `src/row`

`ReanimatedSwipeable`'s pan is internal and exposes no release callback carrying
drag position — its `onSwipeable*` props fire only when the row settles open and
carry only direction. We therefore can't ask the library "was this a committed
release?" and must observe release with our own gesture and our own latch. That
gesture/haptic/worklet plumbing is substantial enough to keep out of the row
wrapper; the row just wires these hooks in.

## Invariants & conventions (please preserve)

- **One release fires at most one action.** `takeCommittedEdge` _clears_ the
  latch it reads, and checks leading before trailing. Don't change it to read
  without clearing, or to fire both edges — a single gesture commits one edge.
- **Both latches reset on `onFinalize`.** A cancelled or non-committing gesture
  must leave nothing armed for the next drag. Keep the `resetCommittedEdges` call
  in `onFinalize`.
- **The registry is not React state.** Action cells mount/unmount constantly in a
  virtualized list and registration isn't render data. `createCommitActionRegistry`
  is a plain mutable object; its `register` returns an unregister that only clears
  the slot **if it still holds the same callback** (guards against a remount
  having already replaced it). Don't migrate this to `useState`/`useRef` trees.
- **Latch writes and reads are worklets; action runs are JS.** `committedValue.set`,
  `takeCommittedEdge`, and `resetCommittedEdges` run on the UI thread (marked
  `'worklet'`). The actual `onPress` is plain JS — always reach it via
  `scheduleOnRN`, never call it directly from a worklet.
- **The observer must run _simultaneously_, never instead.** It only watches;
  the library's pan still drives the row. Compose with `mergeSimultaneousGestures`
  so a consumer's own `simultaneousWith` is preserved alongside the observer, not
  dropped.
- **Edge-trigger the haptics.** Buzz only on the `false→true` / `true→false`
  crossings (guarding `wasCommitted === false` / `=== true`), never while held.
- **`isCommitted` stays pure.** No shared-value reads inside it — it takes plain
  numbers so the same function serves the worklet and the unit tests. The commit
  point is `commitTokens.threshold` (overshoot past `progress` `1`); an edge with
  `count === 0` never commits.

## When changing this folder

- Tune the commit point in [`tokens.ts`](tokens.ts) (`commitTokens.threshold`),
  not with a magic number inline. The haptic styles (medium commit / light reset)
  are the one thing intentionally inline in `useCommitHaptic`.
- If you change what the row must own or pass (latch shared values, the registry
  shape, the gesture args), update `SwipeableRow.tsx` and this folder's
  `README.md` together.
- Keep the pure pieces (`isCommitted`, `takeCommittedEdge`, `resetCommittedEdges`,
  the registry, `mergeSimultaneousGestures`) unit-testable in isolation — the
  `useAnimatedReaction` / `usePanGesture` bodies themselves aren't, so decisions
  belong in the extracted helpers.
