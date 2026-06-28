/**
 * Imperative handle exposed by a swipeable row, registered with the list so the
 * provider can coordinate open/close behavior across rows.
 */
export interface SwipeableRowHandle {
  /** Close the row if open. */
  close: () => void;
}
