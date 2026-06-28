import { createRef } from 'react';
import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { FlashListRef } from '@shopify/flash-list';

import { SwipeableFlashList } from './SwipeableFlashList';
import type { SwipeableFlashListProps } from './SwipeableFlashList';

type Item = { id: string; title: string };

const items: Item[] = [
  { id: '1', title: 'First' },
  { id: '2', title: 'Second' },
];

const listProps = {
  data: items,
  keyExtractor: (item: Item) => item.id,
} satisfies Pick<SwipeableFlashListProps<Item>, 'data' | 'keyExtractor'>;

describe('SwipeableFlashList', () => {
  it('renders list items through FlashList', async () => {
    await render(
      <SwipeableFlashList
        {...listProps}
        renderItem={({ item }) => <Text testID={`item-${item.id}`}>{item.title}</Text>}
      />
    );

    expect(screen.getByTestId('item-1')).toBeTruthy();
    expect(screen.getByTestId('item-2')).toBeTruthy();
  });

  it('forwards ref to the underlying FlashList', async () => {
    const ref = createRef<FlashListRef<Item>>();

    await render(
      <SwipeableFlashList
        ref={ref}
        {...listProps}
        renderItem={({ item }) => <Text>{item.title}</Text>}
      />
    );

    expect(ref.current).not.toBeNull();
    expect(typeof ref.current?.scrollToOffset).toBe('function');
  });

  it('closes other rows in the list when one row begins to open', async () => {
    await render(
      <SwipeableFlashList {...listProps} renderItem={({ item }) => <Text>{item.title}</Text>} />
    );

    const triggers = screen.getAllByTestId(/-open-trigger$/);
    fireEvent.press(triggers[0]);

    expect(__swipeableCloseMocks[1]).toHaveBeenCalledTimes(1);
    expect(__swipeableCloseMocks[0]).not.toHaveBeenCalled();
  });

  it('auto-wraps items and threads per-item info into trailing actions', async () => {
    await render(
      <SwipeableFlashList
        {...listProps}
        renderItem={({ item }) => <Text>{item.title}</Text>}
        renderTrailingActions={({ item }) => (
          <Text testID={`delete-${item.id}`}>Delete {item.title}</Text>
        )}
      />
    );

    expect(screen.getByTestId('delete-1')).toBeTruthy();
    expect(screen.getByTestId('delete-2')).toBeTruthy();
  });

  it('wraps items in a Pressable and calls onRowPress with the item info', async () => {
    const onRowPress = jest.fn();

    await render(
      <SwipeableFlashList
        {...listProps}
        onRowPress={onRowPress}
        renderItem={({ item }) => <Text testID={`item-${item.id}`}>{item.title}</Text>}
      />
    );

    fireEvent.press(screen.getByTestId('item-2'));

    expect(onRowPress).toHaveBeenCalledTimes(1);
    expect(onRowPress).toHaveBeenCalledWith(expect.objectContaining({ item: items[1], index: 1 }));
  });

  it('allows multiple open rows when allowMultipleOpen is true', async () => {
    await render(
      <SwipeableFlashList
        allowMultipleOpen
        {...listProps}
        renderItem={({ item }) => <Text>{item.title}</Text>}
      />
    );

    const triggers = screen.getAllByTestId(/-open-trigger$/);
    fireEvent.press(triggers[0]);

    expect(__swipeableCloseMocks[1]).not.toHaveBeenCalled();
  });

  it('enables drag highlight on each SwipeableRow by default', async () => {
    await render(
      <SwipeableFlashList
        {...listProps}
        renderItem={({ item }) => <Text testID={`item-${item.id}`}>{item.title}</Text>}
      />
    );

    expect(screen.getAllByTestId('drag-highlight')).toHaveLength(items.length);
  });

  it('forwards noDragHighlight to each SwipeableRow', async () => {
    await render(
      <SwipeableFlashList
        noDragHighlight
        {...listProps}
        renderItem={({ item }) => <Text testID={`item-${item.id}`}>{item.title}</Text>}
      />
    );

    expect(screen.queryByTestId('drag-highlight')).toBeNull();
  });
});
