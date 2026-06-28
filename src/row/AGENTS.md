# `src/row`: the swipeable row

This folder owns the **row primitive** of the swipeable list: a wrapper around
gesture-handler's `ReanimatedSwipeable` that opts into the cross-row coordination
layer in `src/context` and wires in the commit-on-release behavior from
`src/lib`. Keep the _prop surface_ thin (see invariants); the behavior it layers
on is coordination plus commit-on-release, and nothing else.

## Files

- `SwipeableRow.tsx`: the `forwardRef` component and its `SwipeableRowProps`.
- `tokens.ts`: `rowMotionTokens` — iOS 26 Mail-style motion defaults (`friction`,
  `overshootFriction`, `animationOptions`) applied to the underlying
  `ReanimatedSwipeable`. (The commit-point `threshold` lives in
  [`../lib/tokens.ts`](../lib/tokens.ts), with the hooks that use it.)
- `types.ts`: the `SwipeableRowHandle` imperative shape. Nothing else belongs here.

## Mental model

`SwipeableRow` is `ReanimatedSwipeable` plus a bridge to the provider and the
commit-on-release wiring:

1. On mount, it builds a `SwipeableRowHandle` (just `close`) and calls
   `context?.register(id, handle)`, keeping the returned unregister callback for
   cleanup.
2. It exposes that same handle to the parent via `ref` (`useImperativeHandle`).
3. It intercepts `onSwipeableWillOpen` to call `context?.onRowOpen(id)` _before_
   re-invoking the consumer's handler, letting the provider close other rows.

It also renames gesture-handler's `renderLeftActions`/`renderRightActions` to
the writing-direction-aware `renderLeadingActions`/`renderTrailingActions`,
mapping them back at the `ReanimatedSwipeable` boundary. Everything else is
forwarded verbatim.

At that same boundary, each renderer is run through `withActionContext`. The
public `RenderRowActions` lets a consumer return either a single action or an
**array** of them (on-screen left-to-right order). `withActionContext` normalizes
that to an array, lays it out in a row `View`, and wraps each action in a
`SwipeActionProvider` (`../action/SwipeActionContext.tsx`) carrying the swipe
`progress` and that action's `index`/`count`. `index` is the **reveal** order
(the trailing edge reveals right-to-left, so its array is indexed in reverse), so
the convenience components in `src/action` (e.g. `SwipeActionCircle`) stagger in
the order they actually appear. Plain actions that don't read the context are
unaffected — the provider they're wrapped in is simply ignored.

### Commit on release

The row also drives the **pull-to-commit** feature, delegating the logic to
[`../lib`](../lib/AGENTS.md). It owns the state those hooks need and wires them in:

- A per-edge `SharedValue<boolean>` latch (`leadingCommitted`/`trailingCommitted`)
  and a `createCommitActionRegistry()`. Each is passed down through
  `withActionContext`: the latch to the `CommitHaptic`/`useCommitHaptic` for that
  edge (which writes it), and a `registerCommitAction` to the edge action's
  `SwipeActionProvider` (only the `isEdgeAction` slot gets it).
- `useCommitReleaseGesture` builds a second pan that observes release. The row
  wraps the `ReanimatedSwipeable` in a `GestureDetector` for it and feeds it back
  as the swipeable's `simultaneousWith` so both pans run at once. A consumer's own
  `simultaneousWith` is destructured out and merged in, not dropped.

On a committed release the observer runs the edge action's registered callback
(its `onPress` + close), exactly as a tap would. See `../lib` for the latch
handoff and why a second gesture is required.

## Invariants & conventions (please preserve)

- **The prop surface stays thin.** `SwipeableRowProps` is `SwipeableProps` with
  only the left/right → leading/trailing action-renderer rename; every other prop
  is forwarded as-is. The behavior we layer on (coordination, commit-on-release)
  is internal — don't grow a bespoke _prop_ surface beyond that rename.
- **Motion defaults are defaults, not a new prop surface.** `rowMotionTokens`
  (`friction`/`overshootFriction`/`animationOptions`) are passed to
  `ReanimatedSwipeable` _before_ the `{...swipeableProps}` spread, so a consumer
  passing any of those props still wins. Keep them ahead of the spread; never
  move them after it (that would lock consumers out of overriding the feel).
- **Leading/trailing map to gesture-handler's left/right at the boundary.** The
  public props are `renderLeadingActions`/`renderTrailingActions`; they're passed
  to `ReanimatedSwipeable` as `renderLeftActions`/`renderRightActions`. Keep both
  Omit'd from the spread so the rename can't leak the old names through.
- **`onSwipeableWillOpen` is intercepted, not replaced.** It's destructured out
  of the spread so our handler wins, but we always re-invoke the caller's
  `onSwipeableWillOpen?.(direction)` afterward. Keep both calls, in that order.
- **`simultaneousWith` is intercepted, not replaced.** It's destructured out of
  the spread and merged (via `mergeSimultaneousGestures`) with the commit-release
  observer pan, so the consumer's gesture still composes. Keep the merge; never
  pass only the observer and silently drop the consumer's. (Renamed from
  `simultaneousWithExternalGesture` in gesture-handler v3.)
- **Commit-on-release logic lives in `src/lib`.** This file owns the _state_ (the
  per-edge latches and the commit-action registry) and _wires_ the hooks in; the
  haptic/latch/gesture mechanics belong in `../lib`. Only the edge action
  (`isEdgeAction`) gets a `registerCommitAction`. Don't reimplement the latch or
  the observer pan here.
- **The provider is optional.** `context` may be `null` (used standalone). Every
  access is `context?.…`; treat `null` as "no coordination," never an error.
- **`id` comes from `useId()` and the handle is memoized.** The `useEffect` that
  registers depends on `[context, id, handle]`; keep those deps honest so we
  re-register correctly if the provider changes.
- **The gesture-handler ref (`methods`) stays internal.** The only thing exposed
  outward is `SwipeableRowHandle`. Don't leak `SwipeableMethods` through `ref`.

## When changing this folder

- New row behavior that consumers should drive imperatively goes on
  `SwipeableRowHandle` in `types.ts`, wired through `handle`/`useImperativeHandle`,
  and re-exported from `src/index.ts`.
- If you change the public shape (`SwipeableRowProps` or `SwipeableRowHandle`),
  update the `src/index.ts` re-exports and this folder's `README.md`.
- Coordination logic itself belongs in `src/context`, not here. This file is the
  consumer of that layer, not its owner.
