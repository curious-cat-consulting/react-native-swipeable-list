/**
 * Public entry point for react-native-swipeable-list.
 *
 * Internally the library imports directly from source files (to stay
 * tree-shakeable); this barrel exists only to give consumers a single, stable
 * import surface.
 */

// List
export { SwipeableFlashList } from './list/SwipeableFlashList';
export type {
  SwipeableFlashListProps,
  RenderListRowActions,
  OnListRowPress,
} from './list/SwipeableFlashList';

// Row
export { SwipeableRow } from './row/SwipeableRow';
export type { SwipeableRowProps, RenderRowActions } from './row/SwipeableRow';

// Actions
export { SwipeActionCircle } from './action/SwipeActionCircle';
export type { SwipeActionCircleProps, SwipeActionIconName } from './action/SwipeActionCircle';

// Coordination (for advanced / standalone use)
export { SwipeableListProvider, useSwipeableListContext } from './context/SwipeableListContext';
export type {
  SwipeableListContextValue,
  SwipeableListProviderProps,
} from './context/SwipeableListContext';

// Types
export type { SwipeableRowHandle } from './row/types';
