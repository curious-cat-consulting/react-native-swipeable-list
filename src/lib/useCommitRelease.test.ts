import type { SharedValue } from 'react-native-reanimated';

import {
  createCommitActionRegistry,
  mergeSimultaneousGestures,
  resetCommittedEdges,
  takeCommittedEdge,
} from './useCommitRelease';

function sharedValue<T>(initialValue: T): SharedValue<T> {
  let currentValue = initialValue;
  return {
    get value() {
      return currentValue;
    },
    set value(nextValue) {
      currentValue = nextValue;
    },
    get: () => currentValue,
    set: (nextValue) => {
      currentValue =
        typeof nextValue === 'function' ? (nextValue as (value: T) => T)(currentValue) : nextValue;
    },
    addListener: jest.fn(),
    removeListener: jest.fn(),
    modify: jest.fn(),
  };
}

describe('commit-release helpers', () => {
  it('takes the leading committed edge and clears only that latch', () => {
    const leading = sharedValue(true);
    const trailing = sharedValue(false);

    expect(takeCommittedEdge(leading, trailing)).toBe('leading');
    expect(leading.get()).toBe(false);
    expect(trailing.get()).toBe(false);
  });

  it('takes the trailing committed edge and clears only that latch', () => {
    const leading = sharedValue(false);
    const trailing = sharedValue(true);

    expect(takeCommittedEdge(leading, trailing)).toBe('trailing');
    expect(leading.get()).toBe(false);
    expect(trailing.get()).toBe(false);
  });

  it('returns null when no edge is committed', () => {
    expect(takeCommittedEdge(sharedValue(false), sharedValue(false))).toBeNull();
  });

  it('resets both committed edge latches', () => {
    const leading = sharedValue(true);
    const trailing = sharedValue(true);

    resetCommittedEdges(leading, trailing);

    expect(leading.get()).toBe(false);
    expect(trailing.get()).toBe(false);
  });

  it('registers, runs, and unregisters edge commit actions', () => {
    const registry = createCommitActionRegistry();
    const leading = jest.fn();
    const trailing = jest.fn();

    const unregisterLeading = registry.register('leading', leading);
    registry.register('trailing', trailing);

    registry.run('leading');
    registry.run('trailing');
    expect(leading).toHaveBeenCalledTimes(1);
    expect(trailing).toHaveBeenCalledTimes(1);

    unregisterLeading();
    registry.run('leading');
    expect(leading).toHaveBeenCalledTimes(1);
  });

  it('merges the release observer with consumer simultaneous gestures', () => {
    // `mergeSimultaneousGestures` only rearranges its arguments into an array, so
    // sentinel objects stand in for real gesture instances; cast through the
    // function's own parameter types rather than construct heavy gesture mocks.
    type Observer = Parameters<typeof mergeSimultaneousGestures>[0];
    type Simultaneous = NonNullable<Parameters<typeof mergeSimultaneousGestures>[1]>;
    // A single gesture — the non-array member of the `simultaneousWith` union.
    type Gesture = Exclude<Simultaneous, readonly unknown[]>;
    const observer = { name: 'observer' } as unknown as Observer;
    const consumerA = { name: 'a' } as unknown as Gesture;
    const consumerB = { name: 'b' } as unknown as Gesture;

    expect(mergeSimultaneousGestures(observer, undefined)).toBe(observer);
    expect(mergeSimultaneousGestures(observer, consumerA)).toEqual([observer, consumerA]);
    expect(mergeSimultaneousGestures(observer, [consumerA, consumerB])).toEqual([
      observer,
      consumerA,
      consumerB,
    ]);
  });
});
