import {
  FlashList,
  type FlashListProps,
  type FlashListRef,
  type ListRenderItem,
} from '@shopify/flash-list';
import { forwardRef, useCallback } from 'react';
import { Pressable } from 'react-native-gesture-handler';

import { SwipeableListProvider } from '../context/SwipeableListContext';
import { SwipeableRow, type RenderRowActions } from '../row/SwipeableRow';

/**
 * List-level action renderer: {@link RenderRowActions} with the row's
 * `renderItem` info prepended, so actions can be derived per item.
 */
export type RenderListRowActions<T> = (
  info: Parameters<ListRenderItem<T>>[0],
  ...args: Parameters<RenderRowActions>
) => ReturnType<RenderRowActions>;

/**
 * Called when a row's content is tapped, with the row's `renderItem` info so
 * the handler can act on the specific item (e.g. navigate to a detail screen).
 */
export type OnListRowPress<T> = (info: Parameters<ListRenderItem<T>>[0]) => void;

/**
 * Props for {@link SwipeableFlashList}: every FlashList prop, plus the swipe
 * coordination options. Generic over the item type `T`, forwarded verbatim to
 * FlashList so inference on `renderItem`, `data`, etc. is unchanged.
 */
export type SwipeableFlashListProps<T> = FlashListProps<T> & {
  /**
   * Allow more than one row to stay open at a time. When false (default),
   * opening a row closes any other open row.
   */
  allowMultipleOpen?: boolean;

  /**
   * Actions revealed by swiping a row from the leading edge (left in LTR).
   * Forwarded to each auto-rendered {@link SwipeableRow}.
   */
  renderLeadingActions?: RenderListRowActions<T>;

  /**
   * Actions revealed by swiping a row from the trailing edge (right in LTR).
   * Forwarded to each auto-rendered {@link SwipeableRow}.
   */
  renderTrailingActions?: RenderListRowActions<T>;

  /**
   * Called when a row's content is tapped. As a convenience, providing this
   * wraps each item in a `Pressable` so you don't have to make your row content
   * tappable yourself. The handler receives the row's `renderItem` info, so it
   * can act on the specific item. Omit it to leave rows non-interactive.
   */
  onRowPress?: OnListRowPress<T>;

  /**
   * iOS Mail/Notes-style open affordance (on by default for each row). Pass to
   * disable.
   */
  noDragHighlight?: boolean;
};

function SwipeableFlashListInner<T>(
  {
    allowMultipleOpen = false,
    renderLeadingActions,
    renderTrailingActions,
    onRowPress,
    noDragHighlight = false,
    renderItem,
    ...flashListProps
  }: SwipeableFlashListProps<T>,
  ref: React.Ref<FlashListRef<T>>
) {
  // Wrap each rendered item in a SwipeableRow, threading the item/index into
  // the leading/trailing action renderers so they can vary per row. When
  // `onRowPress` is given, wrap the item content in gesture-handler's Pressable
  // (not RN's) so it composes with the swipe pan — a drag to open the row is not
  // mistaken for a tap. The consumer gets a tappable row without hand-rolling one.
  const renderSwipeableItem = useCallback<ListRenderItem<T>>(
    (info) => {
      const content = renderItem?.(info);
      return (
        <SwipeableRow
          noDragHighlight={noDragHighlight}
          renderLeadingActions={
            renderLeadingActions && ((...args) => renderLeadingActions(info, ...args))
          }
          renderTrailingActions={
            renderTrailingActions && ((...args) => renderTrailingActions(info, ...args))
          }>
          {onRowPress ? <Pressable onPress={() => onRowPress(info)}>{content}</Pressable> : content}
        </SwipeableRow>
      );
    },
    [noDragHighlight, renderLeadingActions, renderTrailingActions, onRowPress, renderItem]
  );

  return (
    <SwipeableListProvider allowMultipleOpen={allowMultipleOpen}>
      <FlashList ref={ref} renderItem={renderSwipeableItem} {...flashListProps} />
    </SwipeableListProvider>
  );
}

/**
 * A drop-in FlashList that coordinates swipeable rows.
 *
 * It renders a `SwipeableListProvider` around a standard `FlashList`,
 * forwarding all FlashList props and its ref untouched. Each item is
 * automatically wrapped in a coordinated `SwipeableRow`; pass `renderLeadingActions`
 * and/or `renderTrailingActions` to reveal swipe actions for every row.
 *
 * The `forwardRef` cast preserves the generic `T` through the ref boundary,
 * which `forwardRef`'s built-in types would otherwise erase.
 */
export const SwipeableFlashList = forwardRef(SwipeableFlashListInner) as <T>(
  props: SwipeableFlashListProps<T> & { ref?: React.Ref<FlashListRef<T>> }
) => React.ReactElement;
