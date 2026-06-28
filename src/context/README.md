# Swipeable list coordination context

The coordination layer for swipeable rows. It enforces the "only one row open at
a time" behavior and exposes the pieces needed to wrap your own list.

Most apps never touch this directly; `SwipeableFlashList` already renders the
provider for you. Reach for these exports only when you want the single-open
coordination around a custom list of your own.

## Exports

- `SwipeableListProvider`: provides cross-row coordination to its subtree.
- `useSwipeableListContext()`: read the coordination context from a row.
- `SwipeableListContextValue`: the shape of the context value.
- `SwipeableListProviderProps`: props for the provider.

## How it works

A provider wraps the rows. Each row:

1. On mount, calls `register(id, handle)` and keeps the returned cleanup
   function to unregister on unmount.
2. As it starts opening, calls `onRowOpen(id)`.

When a row reports that it's opening and `allowMultipleOpen` is `false`, the
provider closes every other registered row. That's the whole job.

## `SwipeableListProvider`

```tsx
import { SwipeableListProvider } from 'react-native-swipeable-list';

<SwipeableListProvider allowMultipleOpen={false}>
  {/* your custom list of SwipeableRow elements */}
</SwipeableListProvider>;
```

| Prop                | Type        | Default    | Description                                                                                      |
| ------------------- | ----------- | ---------- | ------------------------------------------------------------------------------------------------ |
| `allowMultipleOpen` | `boolean`   | `false`    | When `false`, opening one row closes the others. When `true`, rows may stay open simultaneously. |
| `children`          | `ReactNode` | (required) | The subtree containing your rows.                                                                |

## `useSwipeableListContext()`

```tsx
import { useSwipeableListContext } from 'react-native-swipeable-list';

const ctx = useSwipeableListContext();
// ctx is null when used outside a provider, a valid standalone case.
const unregister = ctx?.register(id, handle);
```

Returns `SwipeableListContextValue | null`. A `null` result means there is no
provider above this row, which is a **supported** standalone use of
`SwipeableRow`. Treat it as "no coordination," not an error.

### `SwipeableListContextValue`

| Field               | Type                         | Description                                                                |
| ------------------- | ---------------------------- | -------------------------------------------------------------------------- |
| `allowMultipleOpen` | `boolean`                    | Whether multiple rows may be open at once.                                 |
| `register`          | `(id, handle) => () => void` | Register a row's imperative handle; returns an unregister callback.        |
| `onRowOpen`         | `(id) => void`               | Called by a row as it opens; closes other rows unless `allowMultipleOpen`. |

## Notes

- The row registry is held in a `ref`, so registering/unregistering rows never
  re-renders the provider, which matters because list virtualization mounts and
  unmounts cells constantly.
- The context value is memoized, so consumers don't re-render unnecessarily.
