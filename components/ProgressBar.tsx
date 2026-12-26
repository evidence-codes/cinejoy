import { View } from 'react-native';
import { colors, radius } from '@/utils/theme';

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const percent = Math.round(value * 100);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={{ height: 4, borderRadius: radius.pill, backgroundColor: colors.border, overflow: 'hidden' }}
    >
      <View style={{ width: `${percent}%`, height: '100%', borderRadius: radius.pill, backgroundColor: colors.accent }} />
    </View>
  );
}
