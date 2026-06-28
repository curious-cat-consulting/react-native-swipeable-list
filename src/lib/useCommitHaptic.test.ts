import { isCommitted } from './useCommitHaptic';
import { commitTokens } from './tokens';

const threshold = commitTokens.threshold;

describe('isCommitted', () => {
  it('does not commit when the edge reveals no actions', () => {
    expect(isCommitted(999, 0)).toBe(false);
  });

  it('does not commit at resting-open (progress 1, no overshoot)', () => {
    expect(isCommitted(1, 1)).toBe(false);
  });

  it('commits once overdragged the fixed threshold past open', () => {
    // progress 1 = open; commit needs `threshold` more on top.
    expect(isCommitted(1 + threshold - 0.01, 1)).toBe(false);
    expect(isCommitted(1 + threshold, 1)).toBe(true);
  });

  it('uses the same commit point regardless of action count', () => {
    const committedProgress = 1 + threshold;
    expect(isCommitted(committedProgress, 1)).toBe(true);
    expect(isCommitted(committedProgress, 3)).toBe(true);
  });
});
