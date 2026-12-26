import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { colors, type ColorName } from '@/utils/theme';

export type IconName = SymbolViewProps['name'];

export function Icon({ name, size = 22, color = 'text' }: { name: IconName; size?: number; color?: ColorName }) {
  return <SymbolView name={name} size={size} tintColor={colors[color]} resizeMode="scaleAspectFit" />;
}
