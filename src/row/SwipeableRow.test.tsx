import { createRef } from 'react';
import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { CoordinationHarness, RegisteredRow } from '../test-utils/coordinationHarness';
import { SwipeableRow } from './SwipeableRow';
import type { SwipeableRowHandle } from './types';

describe('SwipeableRow', () => {
  it('renders standalone without a provider', async () => {
    await render(
      <SwipeableRow>
        <Text testID="row-content">Item</Text>
      </SwipeableRow>
    );

    expect(screen.getByTestId('row-content')).toBeTruthy();
    expect(screen.getByTestId('mock-swipeable')).toBeTruthy();
  });

  it('forwards onSwipeableWillOpen to the consumer', async () => {
    const onSwipeableWillOpen = jest.fn();

    await render(
      <SwipeableRow onSwipeableWillOpen={onSwipeableWillOpen}>
        <Text>Item</Text>
      </SwipeableRow>
    );

    fireEvent.press(screen.getByTestId('mock-swipeable-open-trigger'));

    expect(onSwipeableWillOpen).toHaveBeenCalledWith('right');
  });

  it('maps leading/trailing renderers onto gesture-handler left/right', async () => {
    await render(
      <SwipeableRow
        renderLeadingActions={() => <Text testID="leading">Archive</Text>}
        renderTrailingActions={() => <Text testID="trailing">Delete</Text>}>
        <Text>Item</Text>
      </SwipeableRow>
    );

    expect(screen.getByTestId('leading')).toBeTruthy();
    expect(screen.getByTestId('trailing')).toBeTruthy();
  });

  it('exposes close on ref and delegates to the underlying swipeable', async () => {
    const ref = createRef<SwipeableRowHandle>();

    await render(
      <SwipeableRow ref={ref}>
        <Text>Item</Text>
      </SwipeableRow>
    );

    ref.current?.close();

    expect(__swipeableCloseMocks[0]).toHaveBeenCalledTimes(1);
  });

  it('closes other rows in the provider when it begins to open', async () => {
    const closeOther = jest.fn();

    await render(
      <CoordinationHarness>
        <RegisteredRow id="other-row" onClose={closeOther} />
        <SwipeableRow>
          <Text>Item</Text>
        </SwipeableRow>
      </CoordinationHarness>
    );

    fireEvent.press(screen.getByTestId('mock-swipeable-open-trigger'));

    expect(closeOther).toHaveBeenCalledTimes(1);
  });

  it('wraps children in DragHighlight by default', async () => {
    await render(
      <SwipeableRow>
        <Text testID="row-content">Item</Text>
      </SwipeableRow>
    );

    expect(screen.getByTestId('drag-highlight')).toBeTruthy();
    expect(screen.getByTestId('row-content')).toBeTruthy();
  });

  it('skips DragHighlight when noDragHighlight is set', async () => {
    await render(
      <SwipeableRow noDragHighlight>
        <Text testID="row-content">Item</Text>
      </SwipeableRow>
    );

    expect(screen.queryByTestId('drag-highlight')).toBeNull();
    expect(screen.getByTestId('row-content')).toBeTruthy();
  });
});
