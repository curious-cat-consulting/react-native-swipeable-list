import ReanimatedSwipeable, {
  type SwipeableMethods,
  type SwipeableProps,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import { GestureDetector } from 'react-native-gesture-handler';
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import { StyleSheet, type LayoutChangeEvent } from 'react-native';
import Animated, { useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';

import { useSwipeableListContext } from '../context/SwipeableListContext';
import { SwipeActionProvider } from '../action/SwipeActionContext';
import { rowMotionTokens } from './tokens';
import { useCommitHaptic } from '../lib/useCommitHaptic';
import {
  createCommitActionRegistry,
  type RegisterCommitAction,
  useCommitReleaseGesture,
} from '../lib/useCommitRelease';
import { DragHighlight } from './DragHighlight';
import type { SwipeableRowHandle } from './types';

/**
 * Drives the commit-point haptic for one edge. Rendered (not returning UI)
 * inside the actions container so it has the live swipe `translation` from
 * gesture-handler and the resolved action `count`; a hook can't be called from
 * `withActionContext`'s plain render callback, so it lives in this component.
 */
function CommitHaptic({
  progress,
  count,
  committed,
}: {
  progress: SharedValue<number>;
  count: number;
  committed: SharedValue<boolean>;
}) {
  useCommitHaptic(progress, count, committed);
  return null;
}

/**
 * Renders the actions revealed when a row is swiped open. Like gesture-handler's
 * `renderLeftActions`/`renderRightActions`, but may return an **array** of
 * actions (one element per action) so the row can stagger them as the row slides
 * — return a single element for one action. Receives the same
 * `(progress, translation, methods)` arguments.
 */
export type RenderRowActions = (
  progress: SharedValue<number>,
  translation: SharedValue<number>,
  methods: SwipeableMethods
) => React.ReactNode | React.ReactNode[];

/**
 * Adapt a consumer's action renderer to gesture-handler's renderer prop. We let
 * consumers return an array of actions (the natural way to list several), then
 * lay them out in a row and give each one its swipe-animation inputs via
 * `SwipeActionProvider` — `progress` plus its own `index`/`count` so the
 * convenience actions (e.g. `SwipeActionCircle`) can scale and stagger with no
 * wiring from the consumer. A single returned element is treated as one action.
 */
function withActionContext(
  render: RenderRowActions | undefined,
  edge: 'leading' | 'trailing',
  // The actions' natural (resting-open) width, owned by the row and measured
  // from this container's layout. Shared so the edge action can read how far the
  // row has been overshot past open (`|translation| - openWidth`) and stretch.
  openWidth: SharedValue<number>,
  committed: SharedValue<boolean>,
  registerCommitAction: RegisterCommitAction
): SwipeableProps['renderRightActions'] | undefined {
  if (!render) {
    return undefined;
  }
  return (progress, translation, methods) => {
    const result = render(progress, translation, methods);
    const actions = Array.isArray(result) ? result : [result];
    const count = actions.length;

    return (
      <Animated.View
        style={styles.actions}
        // Capture the actions' *natural* (unstretched) width so the edge action
        // can tell resting-open from overshoot. The edge action's pill grows
        // this container as it stretches, which re-fires layout — so we lock in
        // the first measurement and ignore the later, stretched ones, else the
        // measured width would chase the stretch and zero out the overshoot.
        onLayout={(e: LayoutChangeEvent) => {
          if (openWidth.value === 0) {
            openWidth.value = e.nativeEvent.layout.width;
          }
        }}>
        {/* Buzz once when the row is overdragged past this edge's commit point.
            Lives here so it sees the live swipe `progress` and the action
            `count`; renders nothing. */}
        <CommitHaptic progress={progress} count={count} committed={committed} />
        {actions.map((action, position) => {
          // Stagger each action by the order it's *revealed*, so they pop in one
          // after another as the row slides. Array order is on-screen
          // left-to-right; the trailing edge reveals right-to-left, so its
          // actions reveal in reverse of their array position.
          const index = edge === 'trailing' ? count - 1 - position : position;
          // The action nearest the dragging edge stretches on overshoot. The
          // trailing edge is pulled from the right, so its edge action is the
          // rightmost on screen (last in the array); the leading edge is pulled
          // from the left, so its edge action is the leftmost (first).
          const isEdgeAction = edge === 'trailing' ? position === count - 1 : position === 0;
          return (
            <SwipeActionProvider
              key={position}
              progress={progress}
              translation={translation}
              openWidth={openWidth}
              index={index}
              count={count}
              isEdgeAction={isEdgeAction}
              registerCommitAction={isEdgeAction ? registerCommitAction : undefined}
              // gesture-handler hands us the row's imperative methods; pass its
              // `close` through so convenience actions can snap the row shut.
              close={() => methods.close()}>
              {action}
            </SwipeActionProvider>
          );
        })}
      </Animated.View>
    );
  };
}

/**
 * Props for {@link SwipeableRow}. This is a thin wrapper over
 * `ReanimatedSwipeable`, so every one of its props is forwarded verbatim,
 * except gesture-handler's left/right action renderers are renamed to the
 * writing-direction-aware `renderLeadingActions`/`renderTrailingActions` (which
 * may return an array of actions; see {@link RenderRowActions}). The behavior
 * layered on top is registration with the surrounding `SwipeableListProvider`
 * for single-open coordination, plus supplying each action its swipe-animation
 * context.
 */
export type SwipeableRowProps = Omit<SwipeableProps, 'renderLeftActions' | 'renderRightActions'> & {
  /** Actions revealed by swiping from the leading edge (left in LTR). */
  renderLeadingActions?: RenderRowActions;

  /** Actions revealed by swiping from the trailing edge (right in LTR). */
  renderTrailingActions?: RenderRowActions;

  /**
   * iOS Mail/Notes-style open affordance (on by default). Pass to disable.
   */
  noDragHighlight?: boolean;
};

function SwipeableRowInner(
  {
    onSwipeableWillOpen,
    onSwipeableWillClose,
    renderLeadingActions,
    renderTrailingActions,
    simultaneousWith,
    noDragHighlight = false,
    children,
    ...swipeableProps
  }: SwipeableRowProps,
  ref: React.Ref<SwipeableRowHandle>
) {
  const id = useId();
  const context = useSwipeableListContext();
  const methods = useRef<SwipeableMethods>(null);
  const openProgress = useSharedValue(0);
  const isRowOpen = useSharedValue(false);
  const highlightEnabled = !noDragHighlight;
  const highlightGestureConfig = useMemo(
    () =>
      highlightEnabled
        ? {
            progress: openProgress,
            isRowOpen,
            spring: rowMotionTokens.animationOptions,
          }
        : undefined,
    [highlightEnabled, isRowOpen, openProgress]
  );

  // The resting-open width of each edge's actions, measured from layout and
  // handed to the action context so the edge action can stretch on overshoot.
  // Separate per edge since the two sides reveal different actions.
  const leadingOpenWidth = useSharedValue(0);
  const trailingOpenWidth = useSharedValue(0);
  const leadingCommitted = useSharedValue(false);
  const trailingCommitted = useSharedValue(false);
  const commitActions = useMemo(() => createCommitActionRegistry(), []);

  const registerLeadingCommitAction = useCallback<RegisterCommitAction>(
    (run) => {
      return commitActions.register('leading', run);
    },
    [commitActions]
  );

  const registerTrailingCommitAction = useCallback<RegisterCommitAction>(
    (run) => {
      return commitActions.register('trailing', run);
    },
    [commitActions]
  );

  const runCommitAction = useCallback(
    (edge: 'leading' | 'trailing') => {
      commitActions.run(edge);
    },
    [commitActions]
  );

  const { releaseObserverGesture, simultaneousWithReleaseObserver } = useCommitReleaseGesture({
    // gesture-handler v3 allows these as `SharedValue`s on the swipeable, but the
    // observer only mirrors plain values for its activation threshold; the row
    // doesn't drive them with shared values, so read them as plain.
    dragOffsetFromLeft: swipeableProps.dragOffsetFromLeft as number | undefined,
    dragOffsetFromRight: swipeableProps.dragOffsetFromRight as number | undefined,
    enableTrackpadTwoFingerGesture: swipeableProps.enableTrackpadTwoFingerGesture as
      | boolean
      | undefined,
    enabled: swipeableProps.enabled as boolean | undefined,
    highlight: highlightGestureConfig,
    leadingCommitted,
    runCommitAction,
    simultaneousWith,
    trailingCommitted,
  });

  const rowChildren = highlightEnabled ? (
    <DragHighlight openProgress={openProgress}>{children}</DragHighlight>
  ) : (
    children
  );

  // Bridge gesture-handler's close onto the library's
  // handle so the provider can drive this row imperatively.
  const handle = useMemo<SwipeableRowHandle>(
    () => ({
      close: () => methods.current?.close(),
    }),
    []
  );

  // Expose `close` to the parent via ref.
  useImperativeHandle(ref, () => handle, [handle]);

  // Register with the provider (if any) for the lifetime of the row, so other
  // rows can close this one. `register` returns its own unregister callback.
  useEffect(() => context?.register(id, handle), [context, id, handle]);

  return (
    <GestureDetector gesture={releaseObserverGesture}>
      <ReanimatedSwipeable
        ref={methods}
        // iOS 26 Mail-style motion defaults. Listed *before* the spread so any of
        // these the consumer passes in `swipeableProps` overrides ours.
        friction={rowMotionTokens.friction}
        //overshootFriction={rowMotionTokens.overshootFriction}
        animationOptions={rowMotionTokens.animationOptions}
        // Map our writing-direction prop names onto gesture-handler's left/right,
        // wrapping each renderer so the actions it returns receive swipe-animation
        // context (progress + their index/count) for free.
        renderLeftActions={withActionContext(
          renderLeadingActions,
          'leading',
          leadingOpenWidth,
          leadingCommitted,
          registerLeadingCommitAction
        )}
        renderRightActions={withActionContext(
          renderTrailingActions,
          'trailing',
          trailingOpenWidth,
          trailingCommitted,
          registerTrailingCommitAction
        )}
        simultaneousWith={simultaneousWithReleaseObserver}
        // We intercept `onSwipeableWillOpen`/`onSwipeableWillClose` (destructured
        // out above, so they're not in the spread below) for coordination and the
        // open highlight, then forward to the caller's handlers.
        onSwipeableWillOpen={(direction) => {
          context?.onRowOpen(id); // notify the provider so it can close other rows
          if (highlightEnabled) {
            isRowOpen.value = true;
            openProgress.value = withSpring(1, rowMotionTokens.animationOptions);
          }
          onSwipeableWillOpen?.(direction); // re-invoke the consumer's handler
        }}
        onSwipeableWillClose={(direction) => {
          if (highlightEnabled) {
            isRowOpen.value = false;
            openProgress.value = withSpring(0, rowMotionTokens.animationOptions);
          }
          onSwipeableWillClose?.(direction);
        }}
        {...swipeableProps}>
        {rowChildren}
      </ReanimatedSwipeable>
    </GestureDetector>
  );
}

/**
 * A minimal swipeable row: a direct wrapper around gesture-handler's
 * `ReanimatedSwipeable` that also participates in `SwipeableFlashList`'s single-open
 * coordination when rendered inside one. Used standalone (outside a provider)
 * it behaves exactly like `ReanimatedSwipeable`.
 */
export const SwipeableRow = forwardRef(SwipeableRowInner);

const styles = StyleSheet.create({
  // Lay the actions out in a row. No clipping: each action stays fully visible
  // as the swipe reveals it, so a circle can grow in place from a dot to full
  // size rather than emerging from behind the row's edge.
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
