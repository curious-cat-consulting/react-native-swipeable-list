import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import {
  CoordinationHarness,
  OpenRowTrigger,
  RegisteredRow,
} from '../test-utils/coordinationHarness';
import { useSwipeableListContext } from './SwipeableListContext';

describe('SwipeableListProvider', () => {
  it('returns null from useSwipeableListContext outside a provider', async () => {
    function OutsideProvider() {
      const context = useSwipeableListContext();
      return <Text testID={context === null ? 'missing' : 'present'} />;
    }

    await render(<OutsideProvider />);
    expect(screen.getByTestId('missing')).toBeTruthy();
  });

  it('closes other registered rows when one row opens', async () => {
    const closeA = jest.fn();
    const closeB = jest.fn();

    await render(
      <CoordinationHarness>
        <RegisteredRow id="row-a" onClose={closeA} />
        <RegisteredRow id="row-b" onClose={closeB} />
        <OpenRowTrigger id="row-a" />
      </CoordinationHarness>
    );

    fireEvent.press(screen.getByTestId('open-row-a'));

    expect(closeB).toHaveBeenCalledTimes(1);
    expect(closeA).not.toHaveBeenCalled();
  });

  it('does not close other rows when allowMultipleOpen is true', async () => {
    const closeA = jest.fn();
    const closeB = jest.fn();

    await render(
      <CoordinationHarness allowMultipleOpen>
        <RegisteredRow id="row-a" onClose={closeA} />
        <RegisteredRow id="row-b" onClose={closeB} />
        <OpenRowTrigger id="row-a" />
      </CoordinationHarness>
    );

    fireEvent.press(screen.getByTestId('open-row-a'));

    expect(closeA).not.toHaveBeenCalled();
    expect(closeB).not.toHaveBeenCalled();
  });

  it('stops closing unregistered rows after they unmount', async () => {
    const closeB = jest.fn();

    const { unmount } = await render(
      <CoordinationHarness>
        <RegisteredRow id="row-a" />
        <RegisteredRow id="row-b" onClose={closeB} />
        <OpenRowTrigger id="row-a" />
      </CoordinationHarness>
    );

    await unmount();
    closeB.mockClear();

    await render(
      <CoordinationHarness>
        <RegisteredRow id="row-a" />
        <OpenRowTrigger id="row-a" />
      </CoordinationHarness>
    );

    fireEvent.press(screen.getByTestId('open-row-a'));
    expect(closeB).not.toHaveBeenCalled();
  });
});
