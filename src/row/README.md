# Swipeable row

A swipeable row built on gesture-handler's `ReanimatedSwipeable`. It participates
in `SwipeableFlashList`'s "only one row open at a time" coordination when rendered
inside one, and adds iOS Mail-style **commit-on-release** (overdrag-and-let-go
fires the edge action) on top.

Used standalone (outside a provider) it still works — you just lose the cross-row
coordination; commit-on-release and the motion defaults still apply.

## Exports

- `SwipeableRow`: the row component (a `forwardRef` exposing `SwipeableRowHandle`).
- `SwipeableRowProps`: its props — `ReanimatedSwipeable`'s `SwipeableProps`, but with the left/right action renderers renamed to `renderLeadingActions`/`renderTrailingActions`.
- `RenderRowActions`: the signature shared by both action renderers.
- `SwipeableRowHandle`: the imperative handle exposed via `ref`.

## How it works

`SwipeableRow` forwards every prop to `ReanimatedSwipeable` and adds two things:
coordination with the surrounding `SwipeableListProvider` (if there is one), and
**commit-on-release** for the revealed actions.

1. On mount, it registers a handle (`{ close }`) with the provider and keeps the
   returned cleanup function to unregister on unmount.
2. As it starts opening, it calls `onRowOpen(id)` so the provider can close any
   other open row, then re-invokes your `onSwipeableWillOpen`.

With no provider above it, the coordination steps are no-ops; commit-on-release
still works (it doesn't depend on the provider).

## Commit on release (pull to commit)

Overdrag a row far enough past its open position and a confirming **haptic**
fires — the iOS "let go now and it fires" cue. Release there and the row's **edge
action** (the outermost one, nearest the dragging edge) runs as if tapped: its
`onPress` fires and the row closes. Ease back under the line before releasing and
a lighter **reset haptic** fires to say it won't, matching iOS Mail's full-swipe.

You don't wire anything up for this — drop in `SwipeActionCircle`s (or any
action) and the edge one becomes the commit action automatically. The commit
point is `commitTokens.threshold` in [`../lib/tokens.ts`](../lib/tokens.ts) (an
overshoot past open, default `0.85`).

Under the hood the row runs a second pan gesture _alongside_ gesture-handler's
own — composed via `simultaneousWithExternalGesture`, so it observes the release
without stopping the row from animating. Any `simultaneousWithExternalGesture`
you pass is merged in, not overridden. The haptic + latch logic and the
release-observer gesture live in [`../lib`](../lib/README.md); this folder just
wires them in.

## Motion

`SwipeableRow` ships with iOS 26 Mail-style motion defaults so it eases open
instead of snapping like gesture-handler's defaults: `friction` `1.5`,
`overshootFriction` `8`, and a softer `animationOptions` spring (see
`tokens.ts`). These are just defaults — pass any of `friction`,
`overshootFriction`, or `animationOptions` yourself to override the feel:

```tsx
<SwipeableRow animationOptions={{ duration: 350, dampingRatio: 0.85 }}>
  <YourRowContent />
</SwipeableRow>
```

## Drag highlight

Every row ships with the iOS Mail/Notes open affordance: corners round and the
background tints on touch, staying visible while the row is open. Pass
`noDragHighlight` to disable:

```tsx
<SwipeableRow noDragHighlight>
  <YourRowContent />
</SwipeableRow>

<SwipeableFlashList data={items} renderItem={renderItem} />
```

The wrapper uses `overflow: 'hidden'` so the radius clips content — badges or
separators that intentionally overflow the row may need to live outside the
highlighted area.

## `SwipeableRow`

```tsx
import { SwipeableRow } from 'react-native-swipeable-list';

<SwipeableRow
  renderTrailingActions={renderTrailingActions}
  onSwipeableWillOpen={(direction) => console.log('opening', direction)}>
  <YourRowContent />
</SwipeableRow>;
```

`SwipeableRowProps` mirrors `ReanimatedSwipeable`'s `SwipeableProps` — see
[gesture-handler's `Swipeable` docs](https://docs.swmansion.com/react-native-gesture-handler/docs/components/reanimated_swipeable/)
for the full prop list — with two differences:

- gesture-handler's `renderLeftActions`/`renderRightActions` are renamed to the
  writing-direction-aware `renderLeadingActions`/`renderTrailingActions` (same
  `(progress, translation, methods) => ReactNode` signature).
- `onSwipeableWillOpen` is observed for coordination before your handler runs.

## Imperative handle

```tsx
import { useRef } from 'react';
import { SwipeableRow, type SwipeableRowHandle } from 'react-native-swipeable-list';

const ref = useRef<SwipeableRowHandle>(null);
// later
ref.current?.close();
```

### `SwipeableRowHandle`

| Field   | Type         | Description                 |
| ------- | ------------ | --------------------------- |
| `close` | `() => void` | Close the row if it's open. |

## Notes

- The provider is optional. Outside a `SwipeableListProvider`,
  `useSwipeableListContext()` returns `null` and the row runs uncoordinated —
  this is a supported, first-class use of `SwipeableRow`.
- Only `SwipeableRowHandle` is exposed through `ref`; gesture-handler's own
  `SwipeableMethods` stays internal to the wrapper.
