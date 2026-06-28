# Swipeable list

A drop-in [`FlashList`](https://shopify.github.io/flash-list/) that coordinates
swipeable rows. It renders a `SwipeableListProvider` around a standard
`FlashList`, forwarding every FlashList prop and its ref untouched, and
automatically wraps each item in a `SwipeableRow` — so "only one row open at a
time" works out of the box, without wiring up rows yourself.

If you already use `FlashList`, this is a one-line swap.

## Exports

- `SwipeableFlashList`: the list component (a generic `FlashList` plus coordination).
- `SwipeableFlashListProps<T>`: its props — `FlashListProps<T>` plus `allowMultipleOpen`, the leading/trailing action renderers, and `onRowPress`.
- `RenderListRowActions<T>`: the action-renderer signature (the row's `renderItem` info, then gesture-handler's `progress`/`translation`/`methods`).
- `OnListRowPress<T>`: the `onRowPress` handler signature (the row's `renderItem` info).

## How it works

`SwipeableFlashList` forwards everything to `FlashList` and adds two things: it wraps
the list in a `SwipeableListProvider`, and it wraps each `renderItem` output in
a `SwipeableRow`. Every row registers with the provider, so when one opens the
others close (unless `allowMultipleOpen` is set).

Pass `renderLeadingActions` / `renderTrailingActions` to reveal swipe actions;
each receives the row's `renderItem` info first (so actions can vary per item),
followed by gesture-handler's `progress`, `translation`, and `methods`.

Pass `onRowPress` to make rows tappable: the list wraps each item's content in
gesture-handler's `Pressable` for you and calls the handler with that row's
`renderItem` info. Because it's gesture-handler's `Pressable`, a swipe to open
the row isn't mistaken for a tap.

The `ref` is passed straight through to the underlying `FlashList`, so
imperative methods like `scrollToIndex` work exactly as they normally would.

## `SwipeableFlashList`

```tsx
import { SwipeableFlashList } from 'react-native-swipeable-list';

<SwipeableFlashList
  data={items}
  keyExtractor={(item) => item.id}
  renderItem={({ item }) => <Row item={item} />}
  renderTrailingActions={({ item }) => <DeleteAction id={item.id} />}
  onRowPress={({ item }) => navigation.navigate('Detail', { id: item.id })}
/>;
```

`SwipeableFlashListProps<T>` is `FlashListProps<T>` plus the added fields below — see
the [FlashList docs](https://shopify.github.io/flash-list/docs/usage) for the
full FlashList prop list.

| Prop                    | Type                      | Default | Description                                                                                             |
| ----------------------- | ------------------------- | ------- | ------------------------------------------------------------------------------------------------------- |
| `allowMultipleOpen`     | `boolean`                 | `false` | When `false`, opening a row closes any other open row. When `true`, rows may stay open simultaneously.  |
| `renderLeadingActions`  | `RenderListRowActions<T>` | —       | Actions revealed by swiping a row from the leading edge (left in LTR).                                  |
| `renderTrailingActions` | `RenderListRowActions<T>` | —       | Actions revealed by swiping a row from the trailing edge (right in LTR).                                |
| `onRowPress`            | `OnListRowPress<T>`       | —       | Tapping a row calls this with its `renderItem` info; the list wraps each item in a `Pressable` for you. |
| ...`FlashListProps<T>`  |                           |         | Every FlashList prop (`data`, `renderItem`, `keyExtractor`, …) is forwarded verbatim.                   |

## Notes

- The single-open behavior lives in `src/context`; this component only threads
  `allowMultipleOpen` into the `SwipeableListProvider`.
- Rows are optional participants: a `SwipeableRow` outside any provider runs
  uncoordinated, so mixing plain rows into the list is fine.
- The `ref` resolves to a `FlashListRef<T>`, preserving the item generic across
  the ref boundary.
