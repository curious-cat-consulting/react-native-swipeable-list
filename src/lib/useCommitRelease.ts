import { useMemo } from 'react';
import { usePanGesture, type PanGesture } from 'react-native-gesture-handler';
import type { SwipeableProps } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { withSpring, type SharedValue, type WithSpringConfig } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

// The release observer is built with gesture-handler v3's `usePanGesture` hook.
// It must be a v3 gesture: `ReanimatedSwipeable` v3 runs `simultaneousWith`
// gestures through its relation utils, which read `gestureRelations` /
// `externalSimultaneousHandlers` — fields the legacy `Gesture.Pan()` builder
// lacks (passing a legacy gesture there throws
// "Cannot read property 'simultaneousHandlers' of undefined").

/** The config `usePanGesture` accepts. */
type PanGestureConfig = NonNullable<Parameters<typeof usePanGesture>[0]>;

/** The shape `ReanimatedSwipeable`'s `simultaneousWith` accepts — a gesture or
 * array of gestures. */
type SimultaneousGesture = NonNullable<SwipeableProps['simultaneousWith']>;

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

/**
 * Combine the library's own observer gesture with any consumer-supplied
 * `simultaneousWith` into the array form the swipeable expects, so both run
 * alongside the row's pan without either cancelling the other.
 */
export function mergeSimultaneousGestures(
  observer: PanGesture,
  simultaneous: SimultaneousGesture | undefined
): SimultaneousGesture {
  if (!simultaneous) {
    return observer;
  }
  return Array.isArray(simultaneous) ? [observer, ...simultaneous] : [observer, simultaneous];
}

type UseCommitReleaseGestureArgs = {
  // Gesture-handler v3 lets these be `SharedValue`s on the swipeable, but the
  // observer only mirrors plain values for its activation threshold.
  enabled?: boolean;
  enableTrackpadTwoFingerGesture?: boolean;
  dragOffsetFromLeft?: number;
  dragOffsetFromRight?: number;
  /**
   * A consumer-supplied gesture (or gestures) to run simultaneously with the
   * row's pan. Forwarded to `ReanimatedSwipeable`'s `simultaneousWith` (renamed
   * from `simultaneousWithExternalGesture` in gesture-handler v3).
   */
  simultaneousWith?: SimultaneousGesture;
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
  dragOffsetFromLeft,
  dragOffsetFromRight,
  enableTrackpadTwoFingerGesture,
  enabled,
  leadingCommitted,
  runCommitAction,
  simultaneousWith,
  trailingCommitted,
  highlight,
}: UseCommitReleaseGestureArgs) {
  // Build the observer with v3's `usePanGesture` hook. Its config maps the old
  // builder one-to-one: `.onBegin` → `onBegin`, `.onEnd` → `onDeactivate` (fires
  // after the gesture activated), `.onFinalize` → `onFinalize`.
  const panConfig = useMemo<PanGestureConfig>(
    () => ({
      enabled: enabled !== false,
      enableTrackpadTwoFingerGesture: enableTrackpadTwoFingerGesture ?? false,
      activeOffsetX: [-(dragOffsetFromRight ?? 10), dragOffsetFromLeft ?? 10],
      onBegin: () => {
        'worklet';
        if (highlight) {
          highlight.progress.value = withSpring(1, highlight.spring);
        }
      },
      onDeactivate: () => {
        'worklet';
        const edge = takeCommittedEdge(leadingCommitted, trailingCommitted);
        if (edge) {
          scheduleOnRN(runCommitAction, edge);
        }
      },
      onFinalize: () => {
        'worklet';
        resetCommittedEdges(leadingCommitted, trailingCommitted);
        if (highlight && !highlight.isRowOpen.value) {
          highlight.progress.value = withSpring(0, highlight.spring);
        }
      },
    }),
    [
      dragOffsetFromLeft,
      dragOffsetFromRight,
      enableTrackpadTwoFingerGesture,
      enabled,
      highlight,
      leadingCommitted,
      runCommitAction,
      trailingCommitted,
    ]
  );

  const releaseObserverGesture = usePanGesture(panConfig);

  const simultaneousWithReleaseObserver = useMemo(
    () => mergeSimultaneousGestures(releaseObserverGesture, simultaneousWith),
    [releaseObserverGesture, simultaneousWith]
  );

  return {
    releaseObserverGesture,
    simultaneousWithReleaseObserver,
  };
}
