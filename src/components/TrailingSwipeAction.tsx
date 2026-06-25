import { useCallback } from 'react';
import { Pressable as GHPressable } from 'react-native-gesture-handler';
import type { RefObject } from 'react';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSequence,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { View } from 'react-native';

import { ActionIcon } from './ActionIcon';
import {
  ACTION_WIDTH,
  COMMIT_FRACTION,
  EXPAND_SPRING,
  POP_DISTANCE,
  POP_SPRING,
  SETTLE_SPRING,
} from '../constants';
import { impactLightHaptic, impactMediumHaptic } from '../lib/haptics';
import type { SwipeableRowAction } from '../row/types';

type TrailingSwipeActionProps = Readonly<{
  action: SwipeableRowAction;
  drag: SharedValue<number>;
  rowWidth: SharedValue<number>;
  circleSize: number;
  onActivate: () => void;
  committedRef: RefObject<boolean>;
}>;

/**
 * iOS 26 Mail-style trailing action — faithful port from itemized-home RightActionCircle.
 */
export function TrailingSwipeAction({
  action,
  drag,
  rowWidth,
  circleSize,
  onActivate,
  committedRef,
}: TrailingSwipeActionProps) {
  const popScale = useSharedValue(1);
  const committed = useSharedValue(0);
  const circleMargin = (ACTION_WIDTH - circleSize) / 2;
  const iconSize = circleSize >= 40 ? 20 : 16;
  const sfSymbol = action.sfSymbol ?? 'trash';

  const syncCommitState = useCallback(
    (isCommitted: boolean) => {
      committedRef.current = isCommitted;
      if (isCommitted) impactMediumHaptic();
    },
    [committedRef]
  );

  useAnimatedReaction(
    () => -drag.value,
    (reveal, prev) => {
      if (reveal >= POP_DISTANCE && (prev ?? 0) < POP_DISTANCE) {
        popScale.value = withSequence(withSpring(1.12, POP_SPRING), withSpring(1, SETTLE_SPRING));
        scheduleOnRN(impactLightHaptic);
      }
      const w = rowWidth.value;
      if (w <= 0) return;
      const shouldCommit = reveal >= w * COMMIT_FRACTION ? 1 : 0;
      if (shouldCommit !== committed.value) {
        committed.value = shouldCommit;
        scheduleOnRN(syncCommitState, shouldCommit === 1);
      }
    }
  );

  const expand = useDerivedValue(() => withSpring(committed.value, EXPAND_SPRING));

  const pillStyle = useAnimatedStyle(() => {
    const reveal = Math.max(0, -drag.value);
    const grow = interpolate(reveal, [circleMargin, POP_DISTANCE], [0.35, 1], Extrapolation.CLAMP);
    const stretch = Math.max(0, reveal - ACTION_WIDTH);
    return {
      width: circleSize + expand.value * stretch,
      opacity: interpolate(reveal, [4, 20], [0, 1], Extrapolation.CLAMP),
      transform: [{ scale: grow * popScale.value }],
    };
  });

  return (
    <View style={{ width: ACTION_WIDTH, justifyContent: 'center', alignItems: 'flex-end' }}>
      <Animated.View
        style={[
          {
            height: circleSize,
            borderRadius: circleSize / 2,
            marginRight: circleMargin,
            backgroundColor: action.backgroundColor,
          },
          pillStyle,
        ]}>
        <GHPressable
          accessibilityLabel={action.accessibilityLabel}
          accessibilityRole="button"
          onPress={onActivate}
          style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end' }}>
          <View style={{ width: circleSize, justifyContent: 'center', alignItems: 'center' }}>
            {action.icon ?? (
              <ActionIcon sfSymbol={sfSymbol} color={action.iconColor} size={iconSize} />
            )}
          </View>
        </GHPressable>
      </Animated.View>
    </View>
  );
}
