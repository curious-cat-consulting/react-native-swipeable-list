import { useCallback, useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, type ColorValue } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import * as Haptics from 'expo-haptics';
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated';

import { useSwipeActionContext, type SwipeActionContextValue } from './SwipeActionContext';
import { circleTokens } from './tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * SF Symbol / Material Symbol name(s) passed to `expo-symbols`. Use a string for
 * a single name (iOS SF Symbol), or a platform map for cross-platform rendering
 * (e.g. `{ ios: 'square.and.arrow.up', android: 'share' }`).
 */
export type SwipeActionIconName =
  | string
  | { ios?: string; android?: string; web?: string };

function isSymbolIcon(
  icon: SwipeActionIconName | ((props: { tintColor: ColorValue; size: number }) => ReactNode)
): icon is SwipeActionIconName {
  return (
    typeof icon === 'string' ||
    (typeof icon === 'object' &&
      icon !== null &&
      ('ios' in icon || 'android' in icon || 'web' in icon))
  );
}

/**
 * Extra width (in points) the edge action's pill takes on past its circle when
 * the row is overshot past open. `|translation| - openWidth` is how far the row
 * has been dragged past resting-open, and `stretchFollow` scales how closely the
 * pill tracks it (`1` = the pill's outer edge stays under the finger, so it can
 * follow the drag clear across the row). Returns `0` when not overshooting. A
 * worklet: called from `useAnimatedStyle` on the UI thread.
 */
function overshootStretch(action: SwipeActionContextValue): number {
  'worklet';
  const overshoot = Math.abs(action.translation.value) - action.openWidth.value;
  if (overshoot <= 0) {
    return 0;
  }
  return overshoot * circleTokens.stretchFollow;
}

/**
 * Props for {@link SwipeActionCircle}, a convenience action you drop into a
 * row's `renderLeadingActions`/`renderTrailingActions` instead of hand-rolling
 * the button. It mimics the circular action buttons iOS 26 reveals behind a
 * swiped Mail row: a {@link circleTokens.size}pt circle with a centered
 * SF Symbol that pops into place as the row is swiped open.
 *
 * The swipe animation (progress, plus the stagger when there are several
 * actions) is wired up by the surrounding `SwipeableRow` automatically — you
 * only provide what's unique to this action.
 */
export type SwipeActionCircleProps = {
  /**
   * Icon shown in the circle. Pass an SF Symbol name as a string (e.g.
   * `'trash.fill'`), a platform map (e.g.
   * `{ ios: 'square.and.arrow.up', android: 'share' }`) for cross-platform
   * `expo-symbols` rendering, or a render function for full control —
   * `({ tintColor, size }) => <YourIcon color={tintColor} size={size} />` —
   * which lets callers supply a custom icon without depending on `expo-symbols`.
   */
  icon: SwipeActionIconName | ((props: { tintColor: ColorValue; size: number }) => ReactNode);

  /** Called when the circle is tapped. */
  onPress: () => void;

  /**
   * Don't close the row after `onPress` runs. By default a tap snaps the row
   * shut, the way iOS dismisses a row once you take a swipe action. Set this for
   * an action that should leave the row open (e.g. one that toggles state in
   * place). No effect when rendered outside a `SwipeableRow` (nothing to close).
   *
   * @default false
   */
  noClose?: boolean;

  /**
   * Don't fire a haptic on tap. By default a tap triggers a light haptic,
   * matching the tactile feedback iOS gives when you take a swipe action. Set
   * this for an action where a tap shouldn't buzz (e.g. one that already triggers
   * its own heavier haptic, or a purely visual toggle).
   *
   * @default false
   */
  noHaptic?: boolean;

  /**
   * Caption shown under the circle (e.g. `'Delete'`, `'Share'`), matching the
   * label iOS places beneath each swipe-action circle. Omit for an unlabeled
   * circle.
   */
  label?: string;

  /** Color of the caption text. @default '#8e8e93' (iOS muted secondary label) */
  labelColor?: ColorValue;

  /** Fill color of the circle. @default '#ff3b30' (iOS destructive red) */
  color?: ColorValue;

  /** Tint of the symbol inside the circle. @default '#ffffff' */
  tintColor?: ColorValue;
};

/**
 * A circular, SF-Symbol action button sized to iOS 26's swipe-action circles.
 * Render one (or several) from a row's action renderer — no animation wiring
 * needed; the `SwipeableRow` supplies it:
 *
 * ```tsx
 * <SwipeableRow
 *   renderTrailingActions={() => [
 *     <SwipeActionCircle icon="pencil" label="Edit" onPress={() => edit(item.id)} />,
 *     <SwipeActionCircle icon="trash.fill" label="Delete" onPress={() => remove(item.id)} />,
 *   ]}>
 *   <RowContent />
 * </SwipeableRow>
 * ```
 *
 * Each circle scales from `0` up to its full {@link circleTokens.size}pt
 * as the row opens. With several siblings, the row staggers them so they pop in one
 * after another, the way iOS does. Tapping a circle fires a light haptic, runs
 * `onPress`, then closes the row — pass `noHaptic` / `noClose` to opt out of
 * either. Rendered outside a `SwipeableRow` (no swipe context), the circle just
 * shows at full size.
 */
export function SwipeActionCircle({
  icon,
  onPress,
  noClose = false,
  noHaptic = false,
  label,
  labelColor = circleTokens.labelColor,
  color = circleTokens.color,
  tintColor = circleTokens.tintColor,
}: SwipeActionCircleProps) {
  // The row provides the swipe progress and this action's slot among its
  // siblings. Absent (standalone use), there's nothing to animate to.
  const action = useSwipeActionContext();

  // Buzz first so the feedback feels immediate, then run the consumer's handler,
  // then snap the row shut — the way iOS responds when you take a swipe action.
  // `action` is null in standalone use, so there's simply nothing to close. The
  // haptic is fire-and-forget; a rejected promise (no haptics hardware) is
  // swallowed so it can't surface as an unhandled rejection.
  const handlePress = useCallback(() => {
    if (!noHaptic) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onPress();
    if (!noClose) {
      action?.close();
    }
  }, [action, noClose, noHaptic, onPress]);

  useEffect(() => {
    if (!action?.isEdgeAction) {
      return undefined;
    }
    return action.registerCommitAction?.(handlePress);
  }, [action, handlePress]);

  // Each circle animates across its own slice of the swipe — circle `index`
  // owns `[index/count, (index+1)/count]` — so siblings pop in one after
  // another instead of all at once.
  const circleStyle = useAnimatedStyle(() => {
    if (!action) {
      return { transform: [{ scale: 1 }], opacity: 1 };
    }
    const sliceStart = action.index / action.count;
    const sliceEnd = (action.index + 1) / action.count;
    // Wait until the swipe has exposed part of this circle's slot before it
    // starts growing, so it isn't clipped at the row's edge as it appears. It
    // grows over the back portion of its slice, finishing as the slice closes.
    const start = sliceStart + (sliceEnd - sliceStart) * circleTokens.leadIn;
    const end = sliceEnd;
    // Clamp so the circle holds at full size once its slice is done (and on
    // overshoot, where progress tends past 1).
    const scale = interpolate(action.progress.value, [start, end], [0, 1], Extrapolation.CLAMP);
    // Fade in over the first part of the growth so the circle emerges from the
    // edge as a faint dot rather than popping in at half size.
    const opacity = interpolate(
      action.progress.value,
      [start, start + (end - start) * 0.4],
      [0, 1],
      Extrapolation.CLAMP
    );

    return {
      opacity,
      transform: [{ scale }],
    };
  });

  // The edge action elongates from a circle into a pill that follows the
  // overshoot, the way iOS Mail's outermost action rubber-bands to fill the gap.
  // We grow only `width` and anchor the pill to the dragging edge with
  // `alignSelf` so it stretches one-directionally — its inner side (and the gap
  // to its neighbor) stays fixed while the outer side follows the finger. The
  // trailing edge is dragged from the right (negative translation), so the pill
  // anchors right (`flex-end`) and grows leftward into the row; leading mirrors.
  // Other actions return an empty style and hold their circle.
  const pillStyle = useAnimatedStyle(() => {
    if (!action?.isEdgeAction) {
      return {};
    }
    return {
      width: circleTokens.size + overshootStretch(action),
      alignSelf: action.translation.value < 0 ? 'flex-end' : 'flex-start',
    };
  });

  return (
    // Scale/fade the circle and its caption together as a single unit so they
    // grow as one — scaling them separately would collapse each toward its own
    // center and make the gap between them shrink, which reads as drift.
    <Animated.View style={[styles.container, circleStyle]}>
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={handlePress}
        style={[styles.circle, { backgroundColor: color }, pillStyle]}>
        {isSymbolIcon(icon) ? (
          <SymbolView
            name={icon as SymbolViewProps['name']}
            tintColor={tintColor}
            size={circleTokens.symbolSize}
          />
        ) : (
          icon({ tintColor, size: circleTokens.symbolSize })
        )}
      </AnimatedPressable>
      {label ? (
        // Hidden from a11y here since the button already carries the label.
        <Animated.Text
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          numberOfLines={1}
          style={[styles.label, { color: labelColor }]}>
          {label}
        </Animated.Text>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Center the circle (and its caption) within the full-height action zone the
  // swipeable reveals.
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  circle: {
    width: circleTokens.size,
    height: circleTokens.size,
    borderRadius: circleTokens.size / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    marginTop: circleTokens.labelGap,
    fontSize: circleTokens.labelSize,
    fontWeight: '500',
    textAlign: 'center',
  },
});
