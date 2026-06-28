# `src/list`: the swipeable list

This folder owns the **list primitive**: a drop-in `FlashList` that wraps its
rows in a `SwipeableListProvider` _and_ auto-wraps each item in a `SwipeableRow`
so coordination works without the caller wiring up rows. Keep it thin; what it
adds to FlashList is the coordination provider, the `allowMultipleOpen` knob,
and the `renderLeadingActions`/`renderTrailingActions` action renderers.

## Files

- `SwipeableFlashList.tsx`: the `SwipeableFlashList` component, its
  `SwipeableFlashListProps<T>`, the `RenderListRowActions<T>` renderer type, and the
  `OnListRowPress<T>` handler type. Nothing else belongs here.

## Mental model

`SwipeableFlashList` is `FlashList` with two wrappers:

1. It splits `allowMultipleOpen`, `renderLeadingActions`, `renderTrailingActions`,
   `onRowPress`, and `renderItem` off the props and forwards everything else to
   `FlashList` verbatim.
2. It renders a `SwipeableListProvider allowMultipleOpen={…}` around the
   `FlashList`.
3. It replaces `renderItem` with one that wraps each item in a `SwipeableRow`,
   threading the row's `renderItem` info into the leading/trailing action
   renderers (so actions can vary per item) — that row registers with the
   provider and gets single-open coordination for free.
4. When `onRowPress` is set, the same wrapper also wraps the item content in
   gesture-handler's `Pressable` bound to that row's info — a convenience so the
   caller gets a tappable row without hand-rolling one. It must be
   gesture-handler's `Pressable` (not React Native's) so it composes with the
   swipe pan and a drag-to-open isn't registered as a tap. Left unset, the
   content is rendered bare (no extra `Pressable`).
5. The `ref` is forwarded straight through to the underlying `FlashList`.

## Invariants & conventions (please preserve)

- **The added prop surface stays small and intentional.** `SwipeableFlashListProps<T>`
  is `FlashListProps<T>` plus `allowMultipleOpen`, the two action renderers, and
  `onRowPress`. Don't grow it casually; new list behavior should usually be a
  FlashList prop the caller already passes, or belong on `SwipeableRow`.
- **`onRowPress` is a convenience, not a passthrough.** It exists so the common
  "tap a row" case doesn't force callers to wrap their own content. The
  `Pressable` is only added when `onRowPress` is set; never wrap unconditionally
  (that would change layout/hit-testing for callers who don't want it).
- **Use gesture-handler's `Pressable`, not React Native's.** It composes with the
  swipe pan so a drag-to-open isn't mistaken for a tap; RN's `Pressable` would
  fire `onRowPress` at the end of a swipe. Keep the import from
  `react-native-gesture-handler`.
- **Action renderers map to `SwipeableRow`'s names, not gesture-handler's.** The
  list forwards `renderLeadingActions`/`renderTrailingActions` straight to
  `SwipeableRow` (which owns the left/right rename). Keep that mapping in sync if
  either side's names change.
- **The auto-wrapping `renderItem` is memoized.** It's a `useCallback` keyed on
  `[renderLeadingActions, renderTrailingActions, renderItem]`; keep those deps
  honest so rows re-render when the renderers change.
- **The ref targets the real `FlashList`.** Consumers expect a `FlashListRef<T>`
  (so `scrollToIndex`, etc. work). Don't intercept or wrap the ref.
- **The generic `T` must survive the ref boundary.** `forwardRef` erases the
  generic, so the export is cast to a generic call signature. Preserve that cast
  if you touch the export; don't "simplify" it away.
- **`allowMultipleOpen` is owned here but enforced in `src/context`.** This file
  only threads the value into the provider. The actual single-open logic lives in
  the context layer; don't reimplement it here.

## When changing this folder

- The coordination provider lives in `src/context`; this folder is a consumer of
  it, not its owner. Behavior changes to single-open belong there.
- If you change the public shape (`SwipeableFlashListProps`, `RenderListRowActions`),
  update the `src/index.ts` re-exports and this folder's `README.md`.
- Keep the `SwipeableListProvider` wrapping the `FlashList` (not the other way
  around) so rows resolve the context as they mount.
