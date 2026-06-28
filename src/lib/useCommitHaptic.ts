import { useCallback } from 'react';
import * as Haptics from 'expo-haptics';
import { useAnimatedReaction, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { commitTokens } from './tokens';

/**
 * Whether the row is overdragged far enough past resting-open to commit the edge
 * action — releasing here would fire it, and it's the point the haptic marks.
 *
 * gesture-handler's swipe `progress` is `0` closed and `1` at resting-open, and
 * keeps climbing past `1` as the row is overdragged — so `progress - 1` is the
 * overshoot as a fraction of the open width, with no width math of our own. The
 * commit point is a fixed overshoot ({@link commitTokens.threshold}), the same
 * regardless of how many actions the edge reveals. An edge with no actions never
 * commits.
 *
 * A worklet (also callable on the JS thread for tests): pure math, no
 * shared-value reads.
 *
 * @param progressValue Swipe progress: `0` closed, `1` open, `>1` overdragged.
 * @param count Number of actions on this edge.
 */
export function isCommitted(progressValue: number, count: number): boolean {
  'worklet';
  if (count === 0) {
    return false;
  }
  const overshoot = progressValue - 1;
  return overshoot >= commitTokens.threshold;
}

/**
 * Fire a single confirming haptic the moment a swipe is overdragged past its
 * commit point — the overshoot at which releasing would trigger the edge action.
 * This is the haptic-only first half of the "pull to commit" feature: we buzz to
 * say *let go now and it fires*, but don't run any action yet.
 *
 * iOS taps once on the way out and gives a lighter reset tap when you cross
 * back: drag past the line and it buzzes, ease back under it and it marks that
 * the action will no longer fire. We mirror that with an edge-trigger so a
 * finger hovering around the threshold can't machine-gun the haptic.
 *
 * `count` only gates whether there's anything to commit to — an edge with no
 * actions never buzzes; the commit point itself is fixed.
 *
 * @param progress Swipe progress (gesture-handler's): `0` closed, `1` at
 *   resting-open, `>1` while overdragged. Same for either edge, so no sign math.
 * @param count Number of actions revealed on this edge.
 */
export function useCommitHaptic(
  progress: SharedValue<number>,
  count: number,
  committedValue: SharedValue<boolean>
) {
  // Fire-and-forget; a rejected promise (no haptics hardware) is swallowed so it
  // can't surface as an unhandled rejection. Stable so the reaction below isn't
  // torn down and recreated each render.
  const buzzCommit = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }, []);
  const buzzReset = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, []);

  useAnimatedReaction(
    () => isCommitted(progress.value, count),
    (committed, wasCommitted) => {
      committedValue.set(committed);

      // Edge-trigger: buzz only on the false→true crossing, not while held past
      // the line. A lighter true→false buzz marks the reset crossing, matching
      // the "won't fire now" feel when the user drags back under the commit
      // point. `wasCommitted` is null on the first run, so neither edge fires on
      // mount.
      if (committed && wasCommitted === false) {
        // This callback runs on the UI thread; the haptic call is plain JS, so
        // hop it back to the JS thread.
        scheduleOnRN(buzzCommit);
      }
      if (!committed && wasCommitted === true) {
        scheduleOnRN(buzzReset);
      }
    }
  );
}
