import { FlashList, type FlashListProps, type ListRenderItem } from '@shopify/flash-list';
import { useCallback } from 'react';

import { SwipeableRow } from '../row/SwipeableRow';
import type { SwipeableRowAction } from '../row/types';
import { SwipeableListProvider } from './SwipeableListContext';
import type { SwipeableActionProp, SwipeableFlashListProps } from './types';

function resolveAction<T>(
  action: SwipeableActionProp<T> | undefined,
  item: T,
  index: number
): SwipeableRowAction | undefined {
  return typeof action === 'function' ? action(item, index) : action;
}

export function SwipeableFlashList<T>({
  trailingAction,
  leadingAction,
  allowMultipleOpen = false,
  rowBackgroundColor,
  onRowPress,
  renderItem,
  ...flashListProps
}: SwipeableFlashListProps<T>) {
  const renderSwipeableItem = useCallback<ListRenderItem<T>>(
    (info) => {
      const { item, index } = info;
      return (
        <SwipeableRow
          trailingAction={resolveAction(trailingAction, item, index)}
          leadingAction={resolveAction(leadingAction, item, index)}
          backgroundColor={rowBackgroundColor}
          onPress={onRowPress ? () => onRowPress(item, index) : undefined}>
          {renderItem?.(info)}
        </SwipeableRow>
      );
    },
    [trailingAction, leadingAction, rowBackgroundColor, onRowPress, renderItem]
  );

  return (
    <SwipeableListProvider allowMultipleOpen={allowMultipleOpen}>
      <FlashList<T>
        {...(flashListProps as FlashListProps<T>)}
        renderItem={renderItem ? renderSwipeableItem : undefined}
      />
    </SwipeableListProvider>
  );
}
