import { Pressable as GHPressable } from 'react-native-gesture-handler';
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
import { popDistance, swipeAction } from '../row/tokens';
import { impactLightHaptic, impactMediumHaptic } from '../lib/haptics';
import type { SwipeableRowAction, SwipeActionSide } from '../row/types';

type SwipeActionCircleProps = Readonly<{
  action: SwipeableRowAction;
  drag: SharedValue<number>;
  rowWidth: SharedValue<number>;
  side: SwipeActionSide;
  onActivate: () => void;
  /** Set to true while the drag is past the commit point; read on release to fire the action. */
  committed: SharedValue<boolean>;
}>;

const DEFAULT_SYMBOL = {
  trailing: 'trash',
  leading: 'square.and.arrow.up',
} as const;

/**
 * iOS 26 Mail-style swipe action circle. The leading and trailing edges are
 * mirror images, so `side` flips the drag sign and the layout alignment.
 */
export function SwipeActionCircle({
  action,
  drag,
  rowWidth,
  side,
  onActivate,
  committed,
}: SwipeActionCircleProps) {
  const popScale = useSharedValue(1);
  const circleMargin = (swipeAction.width - swipeAction.circleSize) / 2;
  const sfSymbol = action.sfSymbol ?? DEFAULT_SYMBOL[side];

  // Trailing drags reveal in the negative direction; leading in the positive.
  const sign = side === 'leading' ? 1 : -1;
  const trailing = side === 'trailing';

  useAnimatedReaction(
    () => sign * drag.value,
    (reveal, prev) => {
      if (reveal >= popDistance && (prev ?? 0) < popDistance) {
        popScale.value = withSequence(withSpring(1.12), withSpring(1));
        scheduleOnRN(impactLightHaptic);
      }
      const w = rowWidth.value;
      if (w <= 0) return;
      const shouldCommit = reveal >= w * swipeAction.commitFraction;
      if (shouldCommit !== committed.get()) {
        committed.set(shouldCommit);
        if (shouldCommit) scheduleOnRN(impactMediumHaptic);
      }
    }
  );

  const expand = useDerivedValue(() => withSpring(committed.get() ? 1 : 0));

  const pillStyle = useAnimatedStyle(() => {
    const reveal = Math.max(0, sign * drag.value);
    const grow = interpolate(reveal, [circleMargin, popDistance], [0.35, 1], Extrapolation.CLAMP);
    const stretch = Math.max(0, reveal - swipeAction.width);
    return {
      width: swipeAction.circleSize + expand.value * stretch,
      opacity: interpolate(reveal, [4, 20], [0, 1], Extrapolation.CLAMP),
      transform: [{ scale: grow * popScale.value }],
    };
  });

  return (
    <View
      style={{
        width: swipeAction.width,
        justifyContent: 'center',
        alignItems: trailing ? 'flex-end' : 'flex-start',
      }}>
      <Animated.View
        style={[
          {
            height: swipeAction.circleSize,
            borderRadius: swipeAction.circleSize / 2,
            [trailing ? 'marginRight' : 'marginLeft']: circleMargin,
            backgroundColor: action.backgroundColor,
          },
          pillStyle,
        ]}>
        <GHPressable
          accessibilityLabel={action.accessibilityLabel}
          onPress={onActivate}
          style={{
            flex: 1,
            flexDirection: 'row',
            justifyContent: trailing ? 'flex-end' : 'flex-start',
          }}>
          <View
            style={{
              width: swipeAction.circleSize,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
            {action.icon ?? (
              <ActionIcon
                sfSymbol={sfSymbol}
                color={action.iconColor}
                size={swipeAction.iconSize}
              />
            )}
          </View>
        </GHPressable>
      </Animated.View>
    </View>
  );
}
