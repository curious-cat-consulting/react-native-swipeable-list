jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

require('react-native-gesture-handler/jestSetup');

// GH 3.x requires GestureHandlerRootView for GestureDetector; pass children through in tests.
jest.mock('react-native-gesture-handler', () => {
  const actual = jest.requireActual('react-native-gesture-handler');
  const { Pressable } = require('react-native');
  return {
    ...actual,
    GestureDetector: ({ children }) => children,
    // GH 3.x's real `usePanGesture` reaches into reanimated internals
    // (`useHandler`, `isSharedValue`, …) that the reanimated mock doesn't
    // provide. These unit tests only assert rendering/wiring, not the native
    // gesture, so return a lightweight stub gesture object.
    usePanGesture: (config) => ({ __isStubGesture: true, config }),
    Pressable,
  };
});

jest.mock('@shopify/flash-list', () => {
  const React = require('react');
  const { FlatList } = require('react-native');

  return {
    FlashList: React.forwardRef((props, ref) => React.createElement(FlatList, { ...props, ref })),
  };
});

/** Per-instance `close` mocks, in mount order, for assertions in row/list tests. */
const swipeableCloseMocks = [];

jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  const React = require('react');
  const { Pressable, View } = require('react-native');

  const MockReanimatedSwipeable = React.forwardRef(
    (
      {
        children,
        onSwipeableWillOpen,
        renderLeftActions,
        renderRightActions,
        testID = 'mock-swipeable',
      },
      ref
    ) => {
      const closeRef = React.useRef(null);

      if (!closeRef.current) {
        closeRef.current = jest.fn();
        swipeableCloseMocks.push(closeRef.current);
      }

      const methods = {
        close: closeRef.current,
        openLeft: jest.fn(),
        openRight: jest.fn(),
        reset: jest.fn(),
      };

      React.useImperativeHandle(ref, () => methods, []);

      // Eagerly render the action zones (as gesture-handler does) so tests can
      // assert that left/right renderers were forwarded and received args.
      const progress = { value: 0 };
      const translation = { value: 0 };

      return React.createElement(
        View,
        { testID },
        renderLeftActions?.(progress, translation, methods),
        children,
        renderRightActions?.(progress, translation, methods),
        React.createElement(Pressable, {
          testID: `${testID}-open-trigger`,
          onPress: () => onSwipeableWillOpen?.('right'),
        })
      );
    }
  );

  return {
    __esModule: true,
    default: MockReanimatedSwipeable,
  };
});

globalThis.__swipeableCloseMocks = swipeableCloseMocks;

beforeEach(() => {
  swipeableCloseMocks.length = 0;
});
