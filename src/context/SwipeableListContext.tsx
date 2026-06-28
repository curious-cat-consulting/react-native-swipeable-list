import { createContext, useCallback, useContext, useMemo, useRef, type ReactNode } from 'react';

import type { SwipeableRowHandle } from '../row/types';

/**
 * Coordination surface shared between the list and its rows. Rows register
 * themselves on mount so the provider can enforce the single-open invariant and
 * expose imperative helpers (e.g. close-all).
 */
export interface SwipeableListContextValue {
  /**
   * When false (the default), opening one row closes any other open row.
   * When true, multiple rows may stay open at once.
   */
  allowMultipleOpen: boolean;

  /** Register a row's imperative handle. Returns an unregister callback. */
  register: (id: string, handle: SwipeableRowHandle) => () => void;

  /**
   * Called by a row as it begins to open. The provider closes other rows unless
   * `allowMultipleOpen` is set. A no-op when multiple-open is allowed.
   */
  onRowOpen: (id: string) => void;
}

const SwipeableListContext = createContext<SwipeableListContextValue | null>(null);

export interface SwipeableListProviderProps {
  allowMultipleOpen?: boolean;
  children: ReactNode;
}

/**
 * Provides cross-row coordination. Rendered internally by `SwipeableFlashList`, but
 * exported so advanced consumers can wrap their own list while reusing the
 * single-open behavior.
 *
 * The row registry is kept in a ref rather than state: registration churns on
 * every mount/unmount as the list recycles cells, and none of it should trigger
 * a re-render of the provider or its subtree.
 */
export function SwipeableListProvider({
  allowMultipleOpen = false,
  children,
}: SwipeableListProviderProps) {
  const rows = useRef(new Map<string, SwipeableRowHandle>());

  const register = useCallback((id: string, handle: SwipeableRowHandle) => {
    rows.current.set(id, handle);
    return () => {
      rows.current.delete(id);
    };
  }, []);

  const onRowOpen = useCallback(
    (id: string) => {
      if (allowMultipleOpen) {
        return;
      }
      rows.current.forEach((handle, otherId) => {
        if (otherId !== id) {
          handle.close();
        }
      });
    },
    [allowMultipleOpen]
  );

  const value = useMemo<SwipeableListContextValue>(
    () => ({ allowMultipleOpen, register, onRowOpen }),
    [allowMultipleOpen, register, onRowOpen]
  );

  return <SwipeableListContext.Provider value={value}>{children}</SwipeableListContext.Provider>;
}

/**
 * Access the swipeable list coordination context.
 *
 * Returns `null` when a row is rendered outside a provider, which is a valid
 * standalone use of `SwipeableRow`. Callers should treat a missing context as
 * "no coordination" rather than an error.
 */
export function useSwipeableListContext(): SwipeableListContextValue | null {
  return useContext(SwipeableListContext);
}
