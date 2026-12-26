import { Pressable } from 'react-native';
import { colors, radius, space } from '@/utils/theme';
import { Text } from './Text';

export function Button({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', paddingHorizontal: space.xl, borderRadius: radius.md, borderCurve: 'continuous', backgroundColor: colors.accent, opacity: pressed ? 0.8 : 1 })}
    >
      <Text variant="headline" style={{ textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}
