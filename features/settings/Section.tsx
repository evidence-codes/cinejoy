import { Children, type ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Card } from '@/components/Card';
import { Icon, type IconName } from '@/components/Icon';
import { Text } from '@/components/Text';
import { colors, space } from '@/utils/theme';

export function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <Text variant="headline" accessibilityRole="header">{title}</Text>
      <Card>
        {Children.toArray(children).map((child, index) => (
          <View key={index}>
            {index > 0 && <View style={styles.divider} />}
            {child}
          </View>
        ))}
      </Card>
      {note && <Text variant="caption" color="secondary">{note}</Text>}
    </View>
  );
}

interface RowProps {
  icon: IconName;
  label: string;
}

export function ToggleRow({ icon, label, value, onChange }: RowProps & { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.row}>
      <Icon name={icon} size={20} />
      <Text style={styles.label}>{label}</Text>
      <Switch style={{ alignSelf: 'center' }} accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors.border }} />
    </View>
  );
}

export function ValueRow({ icon, label, value, onPress }: RowProps & { value: string; onPress?: () => void }) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessible
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${label}, ${value}`}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.elevated }]}
    >
      <Icon name={icon} size={20} />
      <Text style={styles.label}>{label}</Text>
      <Text variant="callout" color="secondary" style={{ flexShrink: 1, textAlign: 'right' }}>{value}</Text>
      {onPress && <Icon name="chevron.right" size={13} color="secondary" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 50, paddingHorizontal: space.lg, paddingVertical: space.sm },
  label: { flex: 1 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 48 },
});
