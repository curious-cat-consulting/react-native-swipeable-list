import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';

import { SwipeableListProvider, useSwipeableListContext } from '../context/SwipeableListContext';
import type { SwipeableRowHandle } from '../row/types';

/** Registers a fake row handle with the provider for coordination tests. */
export function RegisteredRow({ id, onClose }: { id: string; onClose?: jest.Mock }) {
  const context = useSwipeableListContext();

  useEffect(() => {
    const handle: SwipeableRowHandle = {
      close: () => onClose?.(),
    };
    return context?.register(id, handle);
  }, [context, id, onClose]);

  return null;
}

/** Exposes `onRowOpen` from context so tests can drive coordination directly. */
export function OpenRowTrigger({ id }: { id: string }) {
  const context = useSwipeableListContext();

  return (
    <Pressable testID={`open-${id}`} onPress={() => context?.onRowOpen(id)}>
      <Text>Open {id}</Text>
    </Pressable>
  );
}

export function CoordinationHarness({
  allowMultipleOpen = false,
  children,
}: {
  allowMultipleOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <SwipeableListProvider allowMultipleOpen={allowMultipleOpen}>{children}</SwipeableListProvider>
  );
}
