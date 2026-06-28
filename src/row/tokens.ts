/**
 * Motion tokens for {@link SwipeableRow}, tuned to feel like iOS 26 Mail's
 * swipe rather than gesture-handler's snappier defaults. Applied as
 * **defaults** on the underlying `ReanimatedSwipeable` — a consumer can still
 * override any of them by passing the matching prop.
 */
export const rowMotionTokens = {
  /**
   * Drag resistance: how much slower the row tracks than the finger. iOS has a
   * little weight to it, so we go slightly above gesture-handler's 1:1 default.
   */
  friction: 1.5,

  /**
   * Resistance once dragged past the open threshold. gesture-handler's docs
   * recommend `8`+ "for a native feel" to tame the rubber-band.
   */
  overshootFriction: 8,

  /**
   * Spring config for the release-to-open/close animation (passed to
   * Reanimated's `withSpring`). Softer and more damped than the default so the
   * row eases open instead of snapping.
   */
  animationOptions: {
    damping: 22,
    stiffness: 120,
    mass: 1,
  },
} as const;

/**
 * Visual defaults for {@link DragHighlight}, the iOS Mail/Notes-style open
 * affordance (rounded corners + background tint while the row is open).
 */
export const dragHighlightTokens = {
  /** Continuous-corner-ish rounding once the row opens. */
  radius: 12,

  /** iOS systemGray tint — override per theme in dark mode if needed. */
  tintColor: 'rgba(120,120,128,0.16)',
} as const;
