import { useCallback, useRef, useState } from 'react';
import { I18nManager, Pressable, type LayoutChangeEvent } from 'react-native';
import { Pressable as GHPressable } from 'react-native-gesture-handler';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

import { CIRCLE_ROW_INSET, CIRCLE_SIZE, MIN_CIRCLE_SIZE } from './constants';
import { impactLightHaptic } from './haptics';
import { SwipeAction } from './SwipeAction';
import type { SwipeableRowAction, SwipeableRowProps } from './types';

export function SwipeableRow({
  children,
  onPress,
  accessibilityLabel,
  trailingAction,
  leadingAction,
  onSwipeStateChange,
  backgroundColor,
  topRadius,
  bottomRadius,
}: SwipeableRowProps) {
  const swipeableRef = useRef<SwipeableMethods>(null);
  const trailingCommittedRef = useRef(false);
  const leadingCommittedRef = useRef(false);
  const rowWidth = useSharedValue(0);
  const [rowHeight, setRowHeight] = useState<number | null>(null);
  const rtl = I18nManager.isRTL;

  const circleSize =
    rowHeight == null
      ? CIRCLE_SIZE
      : Math.min(CIRCLE_SIZE, Math.max(MIN_CIRCLE_SIZE, rowHeight - CIRCLE_ROW_INSET * 2));

  const close = useCallback(() => {
    swipeableRef.current?.close();
  }, []);

  const makeActivate = useCallback(
    (action: SwipeableRowAction | undefined) => () => {
      if (!action) return;
      if (action.hapticOnPress !== false) impactLightHaptic();
      action.onPress(close);
    },
    [close]
  );

  const handleSwipeableWillOpen = useCallback(
    (direction: 'left' | 'right') => {
      // ReanimatedSwipeable reports the swipe direction, not the opened side:
      // trailing actions opening arrives as 'left'; leading as 'right'.
      if (direction === 'left' && trailingCommittedRef.current && trailingAction) {
        trailingAction.onPress(close);
        return;
      }
      if (direction === 'right' && leadingCommittedRef.current && leadingAction) {
        leadingAction.onPress(close);
      }
    },
    [close, leadingAction, trailingAction]
  );

  const renderTrailingActions = useCallback(
    (_progress: SharedValue<number>, drag: SharedValue<number>) => {
      if (!trailingAction) return null;
      return (
        <SwipeAction
          action={trailingAction}
          drag={drag}
          rowWidth={rowWidth}
          circleSize={circleSize}
          side="trailing"
          onActivate={makeActivate(trailingAction)}
          committedRef={trailingCommittedRef}
        />
      );
    },
    [circleSize, makeActivate, rowWidth, trailingAction]
  );

  const renderLeadingActions = useCallback(
    (_progress: SharedValue<number>, drag: SharedValue<number>) => {
      if (!leadingAction) return null;
      return (
        <SwipeAction
          action={leadingAction}
          drag={drag}
          rowWidth={rowWidth}
          circleSize={circleSize}
          side="leading"
          onActivate={makeActivate(leadingAction)}
          committedRef={leadingCommittedRef}
        />
      );
    },
    [circleSize, leadingAction, makeActivate, rowWidth]
  );

  const handleSwipeStart = useCallback(() => {
    onSwipeStateChange?.(true);
  }, [onSwipeStateChange]);

  const handleSwipeEnd = useCallback(() => {
    onSwipeStateChange?.(false);
  }, [onSwipeStateChange]);

  const hasRadius = (topRadius ?? 0) > 0 || (bottomRadius ?? 0) > 0;
  const rowPressStyle = ({ pressed }: { pressed: boolean }) => ({
    opacity: pressed ? 0.7 : 1,
    backgroundColor,
    ...(hasRadius
      ? {
          borderTopLeftRadius: topRadius,
          borderTopRightRadius: topRadius,
          borderBottomLeftRadius: bottomRadius,
          borderBottomRightRadius: bottomRadius,
          borderCurve: 'continuous' as const,
          overflow: 'hidden' as const,
        }
      : null),
  });

  const hasSwipeActions = trailingAction != null || leadingAction != null;

  if (!hasSwipeActions) {
    return (
      <Pressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        onPress={onPress}
        style={rowPressStyle}>
        {children}
      </Pressable>
    );
  }

  const trailingOnRight = !rtl;
  const swipeableProps = trailingOnRight
    ? {
        renderRightActions: trailingAction ? renderTrailingActions : undefined,
        renderLeftActions: leadingAction ? renderLeadingActions : undefined,
        rightThreshold: trailingAction ? 40 : undefined,
        leftThreshold: leadingAction ? 40 : undefined,
      }
    : {
        renderLeftActions: trailingAction ? renderTrailingActions : undefined,
        renderRightActions: leadingAction ? renderLeadingActions : undefined,
        leftThreshold: trailingAction ? 40 : undefined,
        rightThreshold: leadingAction ? 40 : undefined,
      };

  return (
    <Swipeable
      ref={swipeableRef}
      friction={2}
      enableTrackpadTwoFingerGesture
      onSwipeableWillOpen={handleSwipeableWillOpen}
      onSwipeableOpenStartDrag={handleSwipeStart}
      onSwipeableCloseStartDrag={handleSwipeStart}
      onSwipeableOpen={handleSwipeEnd}
      onSwipeableClose={handleSwipeEnd}
      {...swipeableProps}>
      <GHPressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        onPress={onPress}
        onLayout={(e: LayoutChangeEvent) => {
          rowWidth.set(e.nativeEvent.layout.width);
          const h = Math.round(e.nativeEvent.layout.height);
          setRowHeight((prev) => (prev === h ? prev : h));
        }}
        style={rowPressStyle}>
        {children}
      </GHPressable>
    </Swipeable>
  );
}
