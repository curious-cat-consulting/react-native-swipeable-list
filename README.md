# react-native-swipeable-row

iOS 26 Mail-style swipeable list row for React Native. A floating action circle grows in as the row is dragged, pops at full reveal, and stretches into a pill on a full-swipe commit.

## Local development

Link from a sibling app:

```json
"react-native-swipeable-row": "file:../react-native-swipeable-row"
```

Configure Metro to watch the monorepo root:

```js
const path = require('path');
const monorepoRoot = path.resolve(__dirname, '..');
config.watchFolders = [monorepoRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];
```

Add `"react-native-swipeable-row"` to Expo `transpilePackages` in your app config.

## Usage

```tsx
import {
  SwipeableRow,
  deleteAction,
  shareAction,
} from 'react-native-swipeable-row';

<SwipeableRow
  onPress={() => openItem(item.id)}
  backgroundColor={colors.card}
  topRadius={10}
  trailingAction={deleteAction({
    accessibilityLabel: 'Delete item',
    destructiveColor: colors.destructive,
    iconColor: colors.primaryForeground,
    onPress: (close) => confirmDelete(item, close),
  })}
  leadingAction={shareAction({
    accessibilityLabel: 'Share item',
    primaryColor: colors.primary,
    iconColor: colors.primaryForeground,
    onPress: (close) => {
      close();
      shareItem(item);
    },
  })}
>
  <ItemRow item={item} />
</SwipeableRow>
```

## API

- `trailingAction` — trailing edge in LTR (delete side); flips in RTL
- `leadingAction` — leading edge in LTR (share side); flips in RTL
- `deleteAction()` / `shareAction()` — preset helpers; pass a custom `SwipeableRowAction` for anything else
- `backgroundColor`, `topRadius`, `bottomRadius` — applied to sliding row content (iOS Mail-style gap reveal)
- `onSwipeStateChange` — `(isSwiping: boolean) => void` for guarding row taps mid-swipe

## Peer dependencies

`react`, `react-native`, `react-native-gesture-handler`, `react-native-reanimated`, `react-native-worklets`, `expo-haptics`, `expo-symbols`
