import { useMemo } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import type { SwipeableProps } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { withSpring, type SharedValue, type WithSpringConfig } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

export type CommitEdge = 'leading' | 'trailing';
export type RegisterCommitAction = (run: () => void) => () => void;

type CommitActionRegistry = {
  register: (edge: CommitEdge, run: () => void) => () => void;
  run: (edge: CommitEdge) => void;
};

/**
 * Tiny mutable registry for the two edge actions a row can commit on release.
 *
 * This deliberately avoids React state/refs: registration is not render data,
 * and action cells may mount/unmount often inside a virtualized list.
 */
export function createCommitActionRegistry(): CommitActionRegistry {
  const actions: Record<CommitEdge, (() => void) | null> = {
    leading: null,
    trailing: null,
  };

  return {
    register(edge, run) {
      actions[edge] = run;
      return () => {
        if (actions[edge] === run) {
          actions[edge] = null;
        }
      };
    },
    run(edge) {
      actions[edge]?.();
    },
  };
}

/**
 * Return the committed edge to fire, clearing its latch first so one release can
 * only schedule one action.
 */
export function takeCommittedEdge(
  leadingCommitted: SharedValue<boolean>,
  trailingCommitted: SharedValue<boolean>
): CommitEdge | null {
  'worklet';
  if (leadingCommitted.get()) {
    leadingCommitted.set(false);
    return 'leading';
  }
  if (trailingCommitted.get()) {
    trailingCommitted.set(false);
    return 'trailing';
  }
  return null;
}

/** Clear both edge latches when a gesture finalizes without committing. */
export function resetCommittedEdges(
  leadingCommitted: SharedValue<boolean>,
  trailingCommitted: SharedValue<boolean>
) {
  'worklet';
  leadingCommitted.set(false);
  trailingCommitted.set(false);
}

export function mergeSimultaneousGestures<T>(observer: T, simultaneous: T | T[] | undefined) {
  if (!simultaneous) {
    return observer;
  }
  return Array.isArray(simultaneous) ? [observer, ...simultaneous] : [observer, simultaneous];
}

type UseCommitReleaseGestureArgs = Pick<
  SwipeableProps,
  | 'dragOffsetFromLeftEdge'
  | 'dragOffsetFromRightEdge'
  | 'enableTrackpadTwoFingerGesture'
  | 'enabled'
  | 'hitSlop'
  | 'simultaneousWithExternalGesture'
> & {
  leadingCommitted: SharedValue<boolean>;
  trailingCommitted: SharedValue<boolean>;
  runCommitAction: (edge: CommitEdge) => void;
  /** When set, springs in on pan activation and out on finalize unless the row is open. */
  highlight?: {
    progress: SharedValue<number>;
    isRowOpen: SharedValue<boolean>;
    spring: WithSpringConfig;
  };
};

/**
 * Builds the external pan that observes release while gesture-handler's own pan
 * keeps driving the row animation.
 */
export function useCommitReleaseGesture({
  dragOffsetFromLeftEdge,
  dragOffsetFromRightEdge,
  enableTrackpadTwoFingerGesture,
  enabled,
  hitSlop,
  leadingCommitted,
  runCommitAction,
  simultaneousWithExternalGesture,
  trailingCommitted,
  highlight,
}: UseCommitReleaseGestureArgs) {
  const releaseObserverGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(enabled !== false)
        .hitSlop(hitSlop)
        .enableTrackpadTwoFingerGesture(enableTrackpadTwoFingerGesture ?? false)
        .activeOffsetX([-(dragOffsetFromRightEdge ?? 10), dragOffsetFromLeftEdge ?? 10])
        .onBegin(() => {
          'worklet';
          if (highlight) {
            highlight.progress.value = withSpring(1, highlight.spring);
          }
        })
        .onEnd(() => {
          'worklet';
          const edge = takeCommittedEdge(leadingCommitted, trailingCommitted);
          if (edge) {
            scheduleOnRN(runCommitAction, edge);
          }
        })
        .onFinalize(() => {
          'worklet';
          resetCommittedEdges(leadingCommitted, trailingCommitted);
          if (highlight && !highlight.isRowOpen.value) {
            highlight.progress.value = withSpring(0, highlight.spring);
          }
        }),
    [
      dragOffsetFromLeftEdge,
      dragOffsetFromRightEdge,
      enableTrackpadTwoFingerGesture,
      enabled,
      highlight,
      hitSlop,
      leadingCommitted,
      runCommitAction,
      trailingCommitted,
    ]
  );

  const simultaneousWithReleaseObserver = useMemo(
    () => mergeSimultaneousGestures(releaseObserverGesture, simultaneousWithExternalGesture),
    [releaseObserverGesture, simultaneousWithExternalGesture]
  );

  return {
    releaseObserverGesture,
    simultaneousWithReleaseObserver,
  };
}
