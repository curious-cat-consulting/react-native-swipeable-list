import { createContext, useContext, type ReactNode } from 'react';
import type { SharedValue } from 'react-native-reanimated';

/**
 * Animation inputs that a `SwipeableRow` supplies to the action components it
 * reveals, so they can scale/stagger with the swipe without the consumer
 * threading anything by hand. `index` is this action's position among its
 * siblings; `count` is how many siblings share the same swipe.
 */
export interface SwipeActionContextValue {
  /** Swipe progress: `0` when the row is closed, `1` when fully open. */
  progress: SharedValue<number>;

  /**
   * The row's signed pixel offset as it's dragged (gesture-handler's
   * `appliedTranslation`): `0` closed, and at the resting-open point its
   * magnitude equals {@link openWidth}. Dragging *past* open (overshoot) pushes
   * it beyond that — the signal an edge action uses to stretch and rubber-band
   * the way iOS Mail's outermost action does. Negative for the trailing edge,
   * positive for the leading edge.
   */
  translation: SharedValue<number>;

  /**
   * Natural width of the revealed actions, in points — the row's offset
   * magnitude at the resting-open point. Subtract this from `|translation|` to
   * get how far the row has been overshot past open.
   */
  openWidth: SharedValue<number>;

  /** This action's `0`-based position among the siblings in the same renderer. */
  index: number;

  /** Total number of sibling actions sharing this swipe. */
  count: number;

  /**
   * Whether this is the edge action — the one nearest the dragging edge of the
   * row, which iOS stretches to fill the gap when the row is overshot past open.
   * Exactly one action per renderer is the edge action; the rest hold their size.
   */
  isEdgeAction: boolean;

  /**
   * Close the row this action belongs to. Supplied so convenience actions can
   * snap the row shut after firing (the usual behavior once an action is taken)
   * without the consumer threading the row's handle by hand.
   */
  close: () => void;

  /**
   * Register this action as the edge action to run when a full-swipe release
   * commits its edge. Optional so standalone actions and custom action
   * providers don't need to know about commit-release behavior.
   */
  registerCommitAction?: (run: () => void) => () => void;
}

const SwipeActionContext = createContext<SwipeActionContextValue | null>(null);

export interface SwipeActionProviderProps extends SwipeActionContextValue {
  children: ReactNode;
}

/**
 * Provides per-action animation inputs to a single swipe action. `SwipeableRow`
 * renders one of these around each action it reveals (see `SwipeableRow.tsx`),
 * which is why consumers never set `progress`/`index`/`count` themselves.
 */
export function SwipeActionProvider({
  progress,
  translation,
  openWidth,
  index,
  count,
  isEdgeAction,
  close,
  registerCommitAction,
  children,
}: SwipeActionProviderProps) {
  // No memo: the row re-creates this on every action render anyway, and the
  // value is plain numbers plus a few stable shared values.
  return (
    <SwipeActionContext.Provider
      value={{
        progress,
        translation,
        openWidth,
        index,
        count,
        isEdgeAction,
        close,
        registerCommitAction,
      }}>
      {children}
    </SwipeActionContext.Provider>
  );
}

/**
 * Read the surrounding swipe action animation inputs.
 *
 * Returns `null` when an action is rendered outside a `SwipeableRow` (standalone
 * use), which callers should treat as "no swipe to animate to" — i.e. render at
 * full size — rather than an error.
 */
export function useSwipeActionContext(): SwipeActionContextValue | null {
  return useContext(SwipeActionContext);
}
