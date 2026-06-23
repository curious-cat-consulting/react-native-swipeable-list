import type { ReactNode } from 'react';
import type { SymbolViewProps } from 'expo-symbols';

export type SwipeableRowAction = Readonly<{
  accessibilityLabel: string;
  onPress: (close: () => void) => void;
  backgroundColor: string;
  iconColor: string;
  icon?: ReactNode;
  sfSymbol?: SymbolViewProps['name'];
  /** When true (default), light impact when the revealed action is pressed. */
  hapticOnPress?: boolean;
}>;

export type SwipeableRowProps = Readonly<{
  children: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Trailing edge in LTR (delete side); flips automatically in RTL. */
  trailingAction?: SwipeableRowAction;
  /** Leading edge in LTR (share side); flips automatically in RTL. */
  leadingAction?: SwipeableRowAction;
  onSwipeStateChange?: (isSwiping: boolean) => void;
  /**
   * Background of the sliding row content. Put row backgrounds here (not on a wrapper
   * around SwipeableRow) so the area revealed behind the swipe shows the screen
   * background, like iOS Mail.
   */
  backgroundColor?: string;
  /**
   * Corner radii for the sliding row content (top = both top corners, bottom = both
   * bottom corners). Use these instead of rounding + clipping a wrapper so the row
   * keeps its corners while it slides, iOS 26-style.
   */
  topRadius?: number;
  bottomRadius?: number;
}>;

export type SwipeActionSide = 'trailing' | 'leading';
