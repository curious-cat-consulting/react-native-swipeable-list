/**
 * Layout and color tokens for {@link SwipeActionCircle}, sized and themed to
 * iOS 26's swipe-action circles. Grouped here so the magic numbers and default
 * colors live in one place rather than scattered through the component.
 */
export const circleTokens = {
  /** Diameter of an iOS 26-style action circle, in points. */
  size: 44,

  /** Size of the SF Symbol once the swipe is fully open, in points. */
  symbolSize: 22,

  /** Font size of the caption shown under the circle, in points. */
  labelSize: 12,

  /** Gap between the circle and its caption, in points. */
  labelGap: 4,

  /**
   * Fraction of a circle's swipe slice spent exposing its slot before it begins
   * growing. Holding off until ~half the slot is revealed keeps the circle from
   * being clipped at the row's edge as it first appears.
   */
  leadIn: 0.5,

  /**
   * Fraction of the overshoot distance the edge action's pill follows. `1`
   * tracks the drag 1:1 so the pill's outer edge stays under the finger and can
   * follow the overshoot clear across the row; lower it to make the pill lag and
   * read as more elastic.
   */
  stretchFollow: 1,

  /** Default caption color (iOS muted secondary label). */
  labelColor: '#8e8e93',

  /** Default fill color of the circle (iOS destructive red). */
  color: '#ff3b30',

  /** Default tint of the symbol inside the circle. */
  tintColor: '#ffffff',
} as const;
