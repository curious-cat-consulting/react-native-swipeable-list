import type { FlashListProps } from '@shopify/flash-list';

import type { SwipeableRowAction } from '../row/types';

/** A static action, or a resolver that returns one per row (undefined = no action). */
export type SwipeableActionProp<T> =
  | SwipeableRowAction
  | ((item: T, index: number) => SwipeableRowAction | undefined);

/**
 * SwipeableFlashList is a drop-in @shopify/flash-list. All FlashList props pass through;
 * the swipe behavior is configured by the props below.
 */
export type SwipeableFlashListProps<T> = FlashListProps<T> &
  Readonly<{
    /** Trailing edge action (delete side in LTR). Static, or resolved per row. */
    trailingAction?: SwipeableActionProp<T>;
    /** Leading edge action (share side in LTR). Static, or resolved per row. */
    leadingAction?: SwipeableActionProp<T>;
    /** When true, multiple rows can stay open at once. Defaults to false (Mail-style). */
    allowMultipleOpen?: boolean;
    /** Background of each sliding row; see SwipeableRow.backgroundColor. */
    rowBackgroundColor?: string;
    /** Called when a row is pressed. Mirrors SwipeableRow.onPress. */
    onRowPress?: (item: T, index: number) => void;
  }>;
