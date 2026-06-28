# Swipe actions

Convenience components for the buttons revealed when a row is swiped open, so you
don't have to hand-roll the markup. Today that's one component: `SwipeActionCircle`,
a 44pt circular SF-Symbol button styled after iOS 26's Mail swipe actions.

## Exports

- `SwipeActionCircle`: the circular action button.
- `SwipeActionCircleProps`: its props — `icon`, `onPress`, and optional `noClose`/`noHaptic`/`label`/`labelColor`/`color`/`tintColor`.

## Usage

Return one (or an **array**) from a row's action renderer, in on-screen
left-to-right order. You provide only what's unique to each action — the swipe
animation is wired up for you:

```tsx
import { SwipeableRow, SwipeActionCircle } from 'react-native-swipeable-list';

<SwipeableRow
  renderTrailingActions={() => [
    <SwipeActionCircle icon="pencil" label="Edit" onPress={() => edit(item.id)} />,
    <SwipeActionCircle icon="trash.fill" label="Delete" onPress={() => remove(item.id)} />,
  ]}>
  <RowContent />
</SwipeableRow>;
```

This works identically from `SwipeableFlashList`'s `renderTrailingActions` /
`renderLeadingActions`, since the list wraps each item in a `SwipeableRow`.

## The `icon` prop

`icon` takes either form:

- **A string** — an SF Symbol name (e.g. `'trash.fill'`), rendered via
  [`expo-symbols`](https://docs.expo.dev/versions/latest/sdk/symbols/) on iOS.
- **A platform map** — `{ ios: 'square.and.arrow.up', android: 'share' }` for
  cross-platform symbol rendering via `expo-symbols` (SF Symbols on iOS, Material
  Symbols on Android/web).
- **A render function** — `({ tintColor, size }) => ReactNode`, for full control
  over the icon. Use this to supply a cross-platform icon (e.g. a vector icon)
  **without your app depending on `expo-symbols`**:

  ```tsx
  import { Ionicons } from '@expo/vector-icons';

  <SwipeActionCircle
    icon={({ tintColor, size }) => <Ionicons name="trash" color={tintColor} size={size} />}
    label="Delete"
    onPress={() => remove(item.id)}
  />;
  ```

The string path keeps `expo-symbols` as a dependency _of this library_, but the
public prop type is `string` (not an `expo-symbols` type), so consumers who only
pass a render function never depend on `expo-symbols` — not even at the type level.

## How the animation is wired

You never pass `progress`, `index`, or `count`. `SwipeableRow` adapts your action
renderer (`withActionContext` in `../row/SwipeableRow.tsx`): it lays out the array
you returned and wraps each action in a `SwipeActionProvider` carrying the swipe
`progress` plus that action's `index`/`count` (indexed by the order it's
_revealed_ — the trailing edge reveals right-to-left). `SwipeActionCircle` reads
this via `useSwipeActionContext()` and:

- scales itself from `0` up to full size across its slice of the swipe, so
- with several siblings, each pops in after the previous one — the iOS stagger.

Rendered outside a `SwipeableRow` (no context), a `SwipeActionCircle` just shows
at full size.

## What a tap does

Tapping a circle, in order:

1. **Fires a light haptic** (`Haptics.impactAsync(Light)`) — the tactile feedback
   iOS gives when you take a swipe action. Opt out with `noHaptic` (e.g. for an
   action that triggers its own heavier haptic). No-op where haptics aren't
   available.
2. **Runs your `onPress`.**
3. **Closes the row** — the way iOS dismisses a row once you act on it. Opt out
   with `noClose` to leave it open (e.g. an in-place toggle). No effect standalone
   (no row to close).

Both behaviors are on by default so the common case needs no extra props. The
haptic uses `expo-haptics`, already a peer dependency of this library.

## Firing on a committed swipe

A tap isn't the only way an action runs. When you overdrag the row far enough to
**commit** and release (the iOS full-swipe — see
[`../row/README.md`](../row/README.md#commit-on-release-pull-to-commit)), the
**edge** action — the outermost one, nearest the dragging edge, the one that
stretches into a pill — fires automatically. It runs the _same_ path as a tap
(haptic → `onPress` → close), so `noHaptic`/`noClose` apply identically.

You don't opt in: whichever `SwipeActionCircle` ends up as the edge action
registers itself as the row's commit action via the action context. Only the edge
action does this; inner actions only ever fire on tap.

## `SwipeActionCircleProps`

| Prop         | Default     | Description                                                                                 |
| ------------ | ----------- | ------------------------------------------------------------------------------------------- |
| `icon`       | —           | SF Symbol name (string), platform map (`{ ios, android, web? }`), or `({ tintColor, size }) => ReactNode` (required). |
| `onPress`    | —           | Called when the circle is tapped (required).                                                |
| `noClose`    | `false`     | Set to leave the row open after `onPress` (default closes it). No effect standalone.        |
| `noHaptic`   | `false`     | Set to suppress the tap haptic (default fires a light one).                                 |
| `label`      | —           | Caption shown under the circle (e.g. `'Delete'`). Omit for none.                            |
| `labelColor` | `'#8e8e93'` | Color of the caption text (iOS muted secondary label).                                      |
| `color`      | `'#ff3b30'` | Fill color of the circle (iOS destructive red).                                             |
| `tintColor`  | `'#ffffff'` | Tint of the icon inside the circle.                                                         |
