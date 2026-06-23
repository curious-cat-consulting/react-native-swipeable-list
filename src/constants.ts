/** In-flow width of the action area; defines the open snap point. */
export const ACTION_WIDTH = 72;
export const CIRCLE_SIZE = 44;
export const MIN_CIRCLE_SIZE = 28;
/** Minimum gap kept between the circle and the row's top/bottom edges. */
export const CIRCLE_ROW_INSET = 5;
/** Reveal distance at which the circle reaches full size and pops. */
export const POP_DISTANCE = ACTION_WIDTH;
/** Fraction of the row width the drag must pass for release to commit (full swipe). */
export const COMMIT_FRACTION = 0.55;

export const POP_SPRING = { damping: 14, stiffness: 400 } as const;
export const SETTLE_SPRING = { damping: 18, stiffness: 300 } as const;
export const EXPAND_SPRING = { damping: 26, stiffness: 300 } as const;
