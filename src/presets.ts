import type { SwipeableRowAction } from './row/types';

type DeleteActionOptions = Readonly<{
  accessibilityLabel: string;
  onPress: (close: () => void) => void;
  destructiveColor: string;
  iconColor: string;
  hapticOnPress?: boolean;
}>;

type ShareActionOptions = Readonly<{
  accessibilityLabel: string;
  onPress: (close: () => void) => void;
  primaryColor: string;
  iconColor: string;
  hapticOnPress?: boolean;
}>;

export function deleteAction({
  accessibilityLabel,
  onPress,
  destructiveColor,
  iconColor,
  hapticOnPress = true,
}: DeleteActionOptions): SwipeableRowAction {
  return {
    accessibilityLabel,
    onPress,
    backgroundColor: destructiveColor,
    iconColor,
    sfSymbol: 'trash',
    hapticOnPress,
  };
}

export function shareAction({
  accessibilityLabel,
  onPress,
  primaryColor,
  iconColor,
  hapticOnPress = true,
}: ShareActionOptions): SwipeableRowAction {
  return {
    accessibilityLabel,
    onPress,
    backgroundColor: primaryColor,
    iconColor,
    sfSymbol: 'square.and.arrow.up',
    hapticOnPress,
  };
}
