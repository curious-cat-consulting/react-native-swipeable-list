import { Text } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { render, screen } from '@testing-library/react-native';

import { SwipeActionProvider, useSwipeActionContext } from './SwipeActionContext';

/**
 * A stand-in for a reanimated shared value. Under the official reanimated mock a
 * shared value is just `{ value }`, and importing `useSharedValue` here would
 * pull in the un-mocked worklets runtime — so tests construct one directly.
 */
const sharedValue = (value: number) => ({ value }) as SharedValue<number>;

/** Renders the context it reads as JSON in a testID so tests can assert it. */
function ContextProbe() {
  const context = useSwipeActionContext();
  if (!context) {
    return <Text testID="context">none</Text>;
  }
  return (
    <Text testID="context">
      {JSON.stringify({
        index: context.index,
        count: context.count,
        progress: context.progress.value,
        translation: context.translation.value,
        openWidth: context.openWidth.value,
        isEdgeAction: context.isEdgeAction,
      })}
    </Text>
  );
}

/** A provider whose shared values mirror what `SwipeableRow` supplies. */
function Provider({ index, count }: { index: number; count: number }) {
  return (
    <SwipeActionProvider
      progress={sharedValue(0.5)}
      translation={sharedValue(-44)}
      openWidth={sharedValue(44)}
      index={index}
      count={count}
      isEdgeAction
      close={jest.fn()}>
      <ContextProbe />
    </SwipeActionProvider>
  );
}

describe('SwipeActionContext', () => {
  it('returns null from useSwipeActionContext outside a provider', async () => {
    await render(<ContextProbe />);
    expect(screen.getByTestId('context')).toHaveTextContent('none');
  });

  it('exposes the values the provider was given', async () => {
    await render(<Provider index={1} count={3} />);
    expect(screen.getByTestId('context')).toHaveTextContent(
      JSON.stringify({
        index: 1,
        count: 3,
        progress: 0.5,
        translation: -44,
        openWidth: 44,
        isEdgeAction: true,
      })
    );
  });
});
