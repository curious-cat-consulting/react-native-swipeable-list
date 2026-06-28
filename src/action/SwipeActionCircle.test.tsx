import { Text } from 'react-native';
import * as Haptics from 'expo-haptics';
import type { SharedValue } from 'react-native-reanimated';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SwipeActionCircle } from './SwipeActionCircle';
import { SwipeActionProvider } from './SwipeActionContext';

// Spy on the haptic so we can assert it fires (and with which style). The real
// call is a no-op under jest, but a spy lets us check it was invoked / skipped.
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
}));

const impactAsync = Haptics.impactAsync as jest.Mock;

beforeEach(() => {
  impactAsync.mockClear();
});

/**
 * A stand-in for a reanimated shared value. Under the official reanimated mock a
 * shared value is just `{ value }`, and importing `useSharedValue` here would
 * pull in the un-mocked worklets runtime — so tests construct one directly.
 */
const sharedValue = (value: number) => ({ value }) as SharedValue<number>;

/**
 * Asserts an SF Symbol with the given `name` is in the rendered tree. The string
 * `icon` path renders an `expo-symbols` host node carrying `name`; we match on
 * that prop in the serialized tree rather than relying on a host-component type.
 */
function expectSymbol(name: string) {
  expect(JSON.stringify(screen.toJSON())).toContain(`"name":"${name}"`);
}

/**
 * Wraps a circle in a `SwipeActionProvider` (as `SwipeableRow` does), so the
 * swipe-driven `useAnimatedStyle` has a context to read. `progress` of `1` means
 * "fully open" — the circle is at full size.
 */
function InRow({
  index = 0,
  count = 1,
  close = jest.fn(),
  translation = -44,
  openWidth = 44,
  isEdgeAction = false,
  registerCommitAction,
  children,
}: {
  index?: number;
  count?: number;
  close?: () => void;
  translation?: number;
  openWidth?: number;
  isEdgeAction?: boolean;
  registerCommitAction?: (run: () => void) => () => void;
  children: React.ReactNode;
}) {
  return (
    <SwipeActionProvider
      progress={sharedValue(1)}
      translation={sharedValue(translation)}
      openWidth={sharedValue(openWidth)}
      index={index}
      count={count}
      isEdgeAction={isEdgeAction}
      registerCommitAction={registerCommitAction}
      close={close}>
      {children}
    </SwipeActionProvider>
  );
}

describe('SwipeActionCircle', () => {
  it('renders a string icon as an SF Symbol', async () => {
    await render(<SwipeActionCircle icon="trash.fill" label="Delete" onPress={jest.fn()} />);
    expectSymbol('trash.fill');
  });

  it('renders a platform icon map via expo-symbols', async () => {
    await render(
      <SwipeActionCircle
        icon={{ ios: 'square.and.arrow.up', android: 'share' }}
        label="Share"
        onPress={jest.fn()}
      />
    );
    // expo-symbols resolves the platform map at render time (iOS name under jest).
    expectSymbol('square.and.arrow.up');
  });

  it('renders a function icon and passes it the tint color and symbol size', async () => {
    const icon = jest.fn(({ tintColor, size }: { tintColor: unknown; size: number }) => (
      <Text testID="custom-icon">{`${String(tintColor)}:${size}`}</Text>
    ));

    await render(<SwipeActionCircle icon={icon} tintColor="#abcdef" onPress={jest.fn()} />);

    expect(screen.getByTestId('custom-icon')).toHaveTextContent('#abcdef:22');
    expect(icon).toHaveBeenCalledWith({ tintColor: '#abcdef', size: 22 });
  });

  it('calls onPress when the circle is tapped', async () => {
    const onPress = jest.fn();
    await render(<SwipeActionCircle icon="trash.fill" label="Delete" onPress={onPress} />);

    fireEvent.press(screen.getByLabelText('Delete'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('closes the row after onPress by default', async () => {
    const onPress = jest.fn();
    const close = jest.fn();
    await render(
      <InRow close={close}>
        <SwipeActionCircle icon="trash.fill" label="Delete" onPress={onPress} />
      </InRow>
    );

    fireEvent.press(screen.getByLabelText('Delete'));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('does not close the row when noClose is set', async () => {
    const onPress = jest.fn();
    const close = jest.fn();
    await render(
      <InRow close={close}>
        <SwipeActionCircle icon="trash.fill" label="Delete" onPress={onPress} noClose />
      </InRow>
    );

    fireEvent.press(screen.getByLabelText('Delete'));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(close).not.toHaveBeenCalled();
  });

  it('does not throw when tapped standalone (no row to close)', async () => {
    const onPress = jest.fn();
    await render(<SwipeActionCircle icon="trash.fill" label="Delete" onPress={onPress} />);

    fireEvent.press(screen.getByLabelText('Delete'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('fires a light haptic on press by default', async () => {
    await render(<SwipeActionCircle icon="trash.fill" label="Delete" onPress={jest.fn()} />);

    fireEvent.press(screen.getByLabelText('Delete'));
    expect(impactAsync).toHaveBeenCalledTimes(1);
    expect(impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
  });

  it('does not fire a haptic when noHaptic is set', async () => {
    await render(
      <SwipeActionCircle icon="trash.fill" label="Delete" onPress={jest.fn()} noHaptic />
    );

    fireEvent.press(screen.getByLabelText('Delete'));
    expect(impactAsync).not.toHaveBeenCalled();
  });

  it('exposes the label as the button accessibility label', async () => {
    await render(<SwipeActionCircle icon="pencil" label="Edit" onPress={jest.fn()} />);

    const button = screen.getByLabelText('Edit');
    expect(button.props.accessibilityRole).toBe('button');
  });

  it('renders the caption text when a label is given', async () => {
    await render(<SwipeActionCircle icon="pencil" label="Edit" onPress={jest.fn()} />);
    // The caption is hidden from a11y (the button already carries the label), so
    // it's only found with hidden elements included — which also asserts it stays
    // out of the a11y tree.
    expect(screen.queryByText('Edit')).toBeNull();
    expect(screen.getByText('Edit', { includeHiddenElements: true })).toBeTruthy();
  });

  it('renders no caption when label is omitted', async () => {
    await render(<SwipeActionCircle icon="pencil" onPress={jest.fn()} />);
    // Include hidden elements: the caption would be a11y-hidden if present, so a
    // plain query would pass even if it were rendered.
    expect(screen.queryByText('Edit', { includeHiddenElements: true })).toBeNull();
  });

  it('renders at full size standalone (no swipe context, no error)', async () => {
    // No provider: useSwipeActionContext() is null. Should render fine.
    await render(<SwipeActionCircle icon="trash.fill" label="Delete" onPress={jest.fn()} />);
    expect(screen.getByLabelText('Delete')).toBeTruthy();
  });

  it('renders inside a SwipeActionProvider (swipe context present)', async () => {
    await render(
      <InRow index={1} count={2}>
        <SwipeActionCircle icon="archivebox.fill" label="Archive" onPress={jest.fn()} />
      </InRow>
    );
    expect(screen.getByLabelText('Archive')).toBeTruthy();
    expectSymbol('archivebox.fill');
  });

  it('registers the edge action as the commit-release action', async () => {
    const onPress = jest.fn();
    const close = jest.fn();
    let commitAction: (() => void) | undefined;
    const registerCommitAction = jest.fn((run: () => void) => {
      commitAction = run;
      return jest.fn();
    });

    await render(
      <InRow close={close} isEdgeAction registerCommitAction={registerCommitAction}>
        <SwipeActionCircle icon="trash.fill" label="Delete" onPress={onPress} />
      </InRow>
    );

    expect(registerCommitAction).toHaveBeenCalledTimes(1);

    commitAction?.();

    expect(impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('does not register non-edge actions for commit-release', async () => {
    const registerCommitAction = jest.fn(() => jest.fn());

    await render(
      <InRow registerCommitAction={registerCommitAction}>
        <SwipeActionCircle icon="pencil" label="Edit" onPress={jest.fn()} />
      </InRow>
    );

    expect(registerCommitAction).not.toHaveBeenCalled();
  });

  it('respects noClose when the edge action is committed by release', async () => {
    const onPress = jest.fn();
    const close = jest.fn();
    let commitAction: (() => void) | undefined;
    const registerCommitAction = jest.fn((run: () => void) => {
      commitAction = run;
      return jest.fn();
    });

    await render(
      <InRow close={close} isEdgeAction registerCommitAction={registerCommitAction}>
        <SwipeActionCircle icon="trash.fill" label="Delete" onPress={onPress} noClose />
      </InRow>
    );

    commitAction?.();

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(close).not.toHaveBeenCalled();
  });
});
