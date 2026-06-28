import { StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import { dragHighlightTokens } from './tokens';

/**
 * Wraps row content with an iOS Mail/Notes-style affordance: all four corners
 * round and the background tints on touch and while the row is open.
 */
export function DragHighlight({
  openProgress,
  children,
  testID = 'drag-highlight',
}: {
  openProgress: SharedValue<number>;
  children: React.ReactNode;
  testID?: string;
}) {
  const animatedStyle = useAnimatedStyle(() => ({
    borderRadius: openProgress.value * dragHighlightTokens.radius,
    backgroundColor: interpolateColor(
      openProgress.value,
      [0, 1],
      ['transparent', dragHighlightTokens.tintColor]
    ),
  }));

  return (
    <Animated.View testID={testID} style={[styles.fill, styles.clip, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  clip: {
    overflow: 'hidden',
  },
});
