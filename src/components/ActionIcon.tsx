import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Platform, View } from 'react-native';

type ActionIconProps = Readonly<{
  sfSymbol: SymbolViewProps['name'];
  color: string;
  size: number;
}>;

const ANDROID_SYMBOLS: Partial<Record<string, keyof typeof MaterialCommunityIcons.glyphMap>> = {
  trash: 'trash-can-outline',
  'square.and.arrow.up': 'export-variant',
};

export function ActionIcon({ sfSymbol, color, size }: ActionIconProps) {
  if (Platform.OS === 'ios') {
    return <SymbolView name={sfSymbol} tintColor={color} size={size} />;
  }

  const materialName = ANDROID_SYMBOLS[String(sfSymbol)] ?? 'help-circle-outline';
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <MaterialCommunityIcons name={materialName} size={size} color={color} />
    </View>
  );
}
