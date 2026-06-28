# Commit-on-release hooks

The internal hooks and worklet helpers behind **pull-to-commit** — the iOS
Mail-style "full swipe" where overdragging a row far enough and releasing fires
its edge action, with a confirming haptic on the way out and a lighter reset
haptic if you ease back under the line.

These are **not** part of the public API. `SwipeableRow` is the only consumer;
nothing here is re-exported from `src/index.ts`. They live in their own folder
because the logic is gesture/haptic plumbing, not row coordination.

## The two halves

The feature splits cleanly into "buzz" and "fire," one hook each:

- **`useCommitHaptic`** — the haptic + the commit _latch_. Watches the swipe
  `progress` and, the moment the row crosses the commit point, fires a medium
  haptic ("let go now and it fires"); on the way back under the line it fires a
  lighter reset haptic ("won't fire now"). It also writes the current committed
  state into a shared value so the release half can read it.
- **`useCommitRelease`** — the _fire_. Builds the pan gesture that observes the
  finger lifting, and on release checks the latch: if the row was committed, it
  runs that edge's action.

## Why a separate release-observer gesture

`ReanimatedSwipeable`'s own pan gesture is internal — it gives us no release
callback that says _whether the commit threshold was crossed_. Its
`onSwipeable*` callbacks only fire when the row settles open and carry just the
swipe direction.

So we run our **own** pan (built with gesture-handler v3's `usePanGesture`)
alongside the library's, composed via `simultaneousWith` so neither cancels the
other. The library's pan keeps animating the row; ours only watches for the
release (`onDeactivate`) and reads the latch. `SwipeableRow` wraps the swipeable
in a `GestureDetector` for this observer and merges any consumer-supplied
`simultaneousWith` in alongside it (`mergeSimultaneousGestures`).

The observer **must** be a v3 gesture (`usePanGesture`), not the legacy
`Gesture.Pan()` builder: v3's `ReanimatedSwipeable` runs `simultaneousWith`
gestures through relation utils that read `gestureRelations` — a field legacy
gestures lack, which otherwise throws
`Cannot read property 'simultaneousHandlers' of undefined`.

## The latch handoff (UI thread ↔ JS thread)

Commit state crosses two threads:

1. `useCommitHaptic`'s `useAnimatedReaction` runs on the **UI thread** and writes
   `committed` into a `SharedValue<boolean>` per edge (`leadingCommitted` /
   `trailingCommitted`).
2. On release, the observer's `onDeactivate` worklet (also UI thread) calls
   `takeCommittedEdge`, which reads those latches, returns the committed edge, and
   **clears it** — so one release can only ever fire one action.
3. If an edge was taken, it hops to JS with `scheduleOnRN(runCommitAction, edge)`
   to run the actual `onPress` (plain JS, can't run on the UI thread).
4. `onFinalize` calls `resetCommittedEdges` to clear both latches, so an
   interrupted or non-committing gesture leaves nothing armed.

## How the edge action is reached

The action's `onPress` lives in `SwipeActionCircle`, not here. The row owns a
small **commit-action registry** (`createCommitActionRegistry`): the edge action
registers its run-callback into the registry (via `registerCommitAction` on the
action context), and `runCommitAction(edge)` looks it up and calls it. The
registry is a plain mutable object, deliberately not React state — action cells
mount and unmount constantly inside a virtualized list, and registration isn't
render data.

## Files

- `useCommitHaptic.ts`: `isCommitted` (pure worklet — is the row past the commit
  point?), and `useCommitHaptic` (the reaction that buzzes and writes the latch).
- `useCommitRelease.ts`: the registry (`createCommitActionRegistry`), the
  latch worklets (`takeCommittedEdge`, `resetCommittedEdges`), the gesture merge
  (`mergeSimultaneousGestures`), and `useCommitReleaseGesture` that assembles the
  observer pan.
- `*.test.ts`: unit coverage for the pure pieces — `isCommitted`'s threshold, and
  the registry/latch/merge helpers (the worklet bodies are exercised by calling
  the helpers directly on the JS thread).

## Tuning

The commit point itself is a single token, `commitTokens.threshold` in
[`tokens.ts`](tokens.ts) — overshoot past resting-open, as a fraction of the
open width (`0.85` = release after an 85%-of-open overdrag). It lives here, not
in `src/row/tokens.ts`, so these hooks don't reach back into the row folder. The
haptic styles (medium commit, light reset) are inline in `useCommitHaptic`.
