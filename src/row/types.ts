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
}>;

export type SwipeActionSide = 'trailing' | 'leading';
