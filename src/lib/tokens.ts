/**
 * Tuning tokens for the commit-on-release hooks in this folder, kept here so
 * `src/lib` owns its own constants instead of reaching back into `src/row`.
 */
export const commitTokens = {
  /**
   * Commit point for the edge action, measured in swipe `progress` *past* the
   * resting-open point (where progress is `1`): how far the row must be
   * overdragged before releasing would fire the edge action — and where iOS
   * gives a single confirming haptic. `0.85` commits at progress `1.85`, an
   * 85%-of-open overdrag. Fixed regardless of how many actions the edge reveals.
   */
  threshold: 0.85,
} as const;
