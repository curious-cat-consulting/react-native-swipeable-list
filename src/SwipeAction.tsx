import type { SharedValue } from 'react-native-reanimated';

import { LeadingSwipeAction } from './LeadingSwipeAction';
import { TrailingSwipeAction } from './TrailingSwipeAction';
import type { SwipeableRowAction, SwipeActionSide } from './types';

type SwipeActionProps = Readonly<{
  action: SwipeableRowAction;
  drag: SharedValue<number>;
  rowWidth: SharedValue<number>;
  circleSize: number;
  side: SwipeActionSide;
  onActivate: () => void;
  onCommitChange: (committed: boolean) => void;
}>;

export function SwipeAction({ side, ...props }: SwipeActionProps) {
  if (side === 'leading') {
    return <LeadingSwipeAction {...props} />;
  }
  return <TrailingSwipeAction {...props} />;
}
