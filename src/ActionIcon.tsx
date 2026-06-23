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

function rgbaToHex(color: string): string {
  if (!color) return '#000000';
  const rgbaRegex =
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(\d*\.?\d+))?\s*\)$/i;
  const match = color.match(rgbaRegex);
  if (!match) return color;

  const [, rStr, gStr, bStr, aStr] = match;
  const r = Math.min(255, parseInt(rStr, 10));
  const g = Math.min(255, parseInt(gStr, 10));
  const b = Math.min(255, parseInt(bStr, 10));
  const a = aStr !== undefined ? Math.round(parseFloat(aStr) * 255) : 255;
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}${a < 255 ? toHex(a) : ''}`;
}

export function ActionIcon({ sfSymbol, color, size }: ActionIconProps) {
  if (Platform.OS === 'ios') {
    return (
      <SymbolView
        name={sfSymbol}
        tintColor={rgbaToHex(color)}
        size={size}
        resizeMode="scaleAspectFit"
      />
    );
  }

  const materialName = ANDROID_SYMBOLS[String(sfSymbol)] ?? 'help-circle-outline';
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <MaterialCommunityIcons name={materialName} size={size} color={color} />
    </View>
  );
}
