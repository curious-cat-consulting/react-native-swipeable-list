export const swipeAction = {
  /** In-flow width of the action area; defines the open snap point. */
  width: 72,
  /** Diameter of the floating action circle (Apple's 44pt minimum touch target). */
  circleSize: 44,
  /** Size of the icon centered in the circle. */
  iconSize: 22,
  /** Fraction of the row width the drag must pass for release to commit (full swipe). */
  commitFraction: 0.55,
} as const;

/** Reveal distance at which the circle reaches full size and pops. */
export const popDistance = swipeAction.width;
