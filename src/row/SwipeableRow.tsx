import { useCallback, useEffect, useId, useMemo, useRef } from 'react';
import { Pressable, type LayoutChangeEvent } from 'react-native';
import { Pressable as GHPressable } from 'react-native-gesture-handler';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

import { SwipeActionCircle } from '../components/SwipeActionCircle';
import { useSwipeableListContext } from '../list/SwipeableListContext';
import { impactLightHaptic } from '../lib/haptics';
import type { SwipeableRowAction, SwipeableRowProps, SwipeActionSide } from './types';

export function SwipeableRow({
  children,
  onPress,
  accessibilityLabel,
  trailingAction,
  leadingAction,
}: SwipeableRowProps) {
  const swipeableRef = useRef<SwipeableMethods>(null);
  const trailingCommitted = useSharedValue(false);
  const leadingCommitted = useSharedValue(false);
  const rowWidth = useSharedValue(0);

  // List coordination: null when used standalone, so all of this is a no-op.
  const list = useSwipeableListContext();
  const rowKey = useId();

  const close = useCallback(() => {
    swipeableRef.current?.close();
  }, []);

  // Register this row so siblings can close it when allowMultipleOpen is false.
  useEffect(() => list?.register({ key: rowKey, close }), [list, rowKey, close]);

  const makeActivate = useCallback(
    (action: SwipeableRowAction) => () => {
      if (action.hapticOnPress !== false) impactLightHaptic();
      action.onPress(close);
    },
    [close]
  );

  // A full swipe past the commit point fires the action on release. Only one
  // side can be committed at a time, so direction doesn't matter here.
  const handleSwipeableWillOpen = useCallback(() => {
    if (trailingCommitted.get() && trailingAction) {
      trailingAction.onPress(close);
    } else if (leadingCommitted.get() && leadingAction) {
      leadingAction.onPress(close);
    }
  }, [close, leadingAction, leadingCommitted, trailingAction, trailingCommitted]);

  const makeRenderAction = useCallback(
    (action: SwipeableRowAction, side: SwipeActionSide) =>
      (_progress: SharedValue<number>, drag: SharedValue<number>) => {
        const committed = side === 'trailing' ? trailingCommitted : leadingCommitted;
        return (
          <SwipeActionCircle
            action={action}
            drag={drag}
            rowWidth={rowWidth}
            side={side}
            onActivate={makeActivate(action)}
            committed={committed}
          />
        );
      },
    [makeActivate, rowWidth, trailingCommitted, leadingCommitted]
  );

  const renderTrailingActions = useMemo(
    () => (trailingAction ? makeRenderAction(trailingAction, 'trailing') : undefined),
    [makeRenderAction, trailingAction]
  );

  const renderLeadingActions = useMemo(
    () => (leadingAction ? makeRenderAction(leadingAction, 'leading') : undefined),
    [makeRenderAction, leadingAction]
  );

  const handleOpen = useCallback(() => {
    list?.onRowOpen(rowKey);
  }, [list, rowKey]);

  const hasSwipeActions = trailingAction != null || leadingAction != null;

  if (!hasSwipeActions) {
    return (
      <Pressable accessibilityLabel={accessibilityLabel} onPress={onPress}>
        {children}
      </Pressable>
    );
  }

  return (
    <Swipeable
      ref={swipeableRef}
      onSwipeableWillOpen={handleSwipeableWillOpen}
      onSwipeableOpen={handleOpen}
      renderRightActions={renderTrailingActions}
      renderLeftActions={renderLeadingActions}>
      <GHPressable
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onLayout={(e: LayoutChangeEvent) => {
          rowWidth.set(e.nativeEvent.layout.width);
        }}>
        {children}
      </GHPressable>
    </Swipeable>
  );
}
