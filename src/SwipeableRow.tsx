import { useCallback, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { I18nManager, Pressable, type LayoutChangeEvent } from 'react-native';
import { Pressable as GHPressable } from 'react-native-gesture-handler';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

import { CIRCLE_ROW_INSET, CIRCLE_SIZE, MIN_CIRCLE_SIZE } from './constants';
import { impactLightHaptic, impactMediumHaptic } from './haptics';
import { SwipeAction } from './SwipeAction';
import type { SwipeableRowAction, SwipeableRowProps, SwipeActionSide } from './types';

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

  const makeCommitChange = useCallback(
    (committedRef: MutableRefObject<boolean>) => (isCommitted: boolean) => {
      committedRef.current = isCommitted;
      if (isCommitted) impactMediumHaptic();
    },
    []
  );

  const handleTrailingCommitChange = useCallback(
    (isCommitted: boolean) => makeCommitChange(trailingCommittedRef)(isCommitted),
    [makeCommitChange]
  );

  const handleLeadingCommitChange = useCallback(
    (isCommitted: boolean) => makeCommitChange(leadingCommittedRef)(isCommitted),
    [makeCommitChange]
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

  const renderAction = useCallback(
    (action: SwipeableRowAction | undefined, side: SwipeActionSide, onCommitChange: (v: boolean) => void) =>
      (_progress: SharedValue<number>, drag: SharedValue<number>) => {
        if (!action) return null;
        return (
          <SwipeAction
            action={action}
            drag={drag}
            rowWidth={rowWidth}
            circleSize={circleSize}
            side={side}
            onActivate={makeActivate(action)}
            onCommitChange={onCommitChange}
          />
        );
      },
    [circleSize, makeActivate, rowWidth]
  );

  const renderTrailingActions = useMemo(
    () => renderAction(trailingAction, 'trailing', handleTrailingCommitChange),
    [handleTrailingCommitChange, renderAction, trailingAction]
  );

  const renderLeadingActions = useMemo(
    () => renderAction(leadingAction, 'leading', handleLeadingCommitChange),
    [handleLeadingCommitChange, leadingAction, renderAction]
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
