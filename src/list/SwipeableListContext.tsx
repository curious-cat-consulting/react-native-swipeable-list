import { createContext, useCallback, useContext, useMemo, useRef, type ReactNode } from 'react';

/** A single registered row: a stable key plus its close handler. */
type RowEntry = Readonly<{ key: string; close: () => void }>;

type SwipeableListContextValue = Readonly<{
  /** Called when a row begins to open; closes siblings unless multiple are allowed. */
  onRowOpen: (key: string) => void;
  /** Registers a row's close handler. Returns an unregister function. */
  register: (entry: RowEntry) => () => void;
}>;

const SwipeableListContext = createContext<SwipeableListContextValue | null>(null);

export function SwipeableListProvider({
  allowMultipleOpen,
  children,
}: Readonly<{ allowMultipleOpen: boolean; children: ReactNode }>) {
  const rows = useRef(new Map<string, () => void>());

  const register = useCallback((entry: RowEntry) => {
    rows.current.set(entry.key, entry.close);
    return () => {
      rows.current.delete(entry.key);
    };
  }, []);

  const onRowOpen = useCallback(
    (key: string) => {
      if (allowMultipleOpen) return;
      for (const [otherKey, close] of rows.current) {
        if (otherKey !== key) close();
      }
    },
    [allowMultipleOpen]
  );

  const value = useMemo(() => ({ onRowOpen, register }), [onRowOpen, register]);

  return <SwipeableListContext.Provider value={value}>{children}</SwipeableListContext.Provider>;
}

/** Optional — null when a row is used outside a SwipeableFlashList. */
export function useSwipeableListContext() {
  return useContext(SwipeableListContext);
}
