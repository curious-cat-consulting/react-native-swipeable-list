import type { RefObject } from 'react';
import type { SharedValue } from 'react-native-reanimated';

import { LeadingSwipeAction } from './components/LeadingSwipeAction';
import { TrailingSwipeAction } from './components/TrailingSwipeAction';
import type { SwipeableRowAction, SwipeActionSide } from './row/types';

type SwipeActionProps = Readonly<{
  action: SwipeableRowAction;
  drag: SharedValue<number>;
  rowWidth: SharedValue<number>;
  circleSize: number;
  side: SwipeActionSide;
  onActivate: () => void;
  committedRef: RefObject<boolean>;
}>;

export function SwipeAction({ side, ...props }: SwipeActionProps) {
  if (side === 'leading') {
    return <LeadingSwipeAction {...props} />;
  }
  return <TrailingSwipeAction {...props} />;
}
