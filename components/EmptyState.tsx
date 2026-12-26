import { View } from 'react-native';
import { space } from '@/utils/theme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export function EmptyState({ icon, title, message }: { icon: IconName; title: string; message: string }) {
  return (
    <View style={{ alignItems: 'center', paddingHorizontal: space.xxl, paddingVertical: 72, gap: space.sm }}>
      <Icon name={icon} size={44} color="secondary" />
      <Text variant="title" style={{ textAlign: 'center', marginTop: space.md }}>{title}</Text>
      <Text variant="callout" color="secondary" style={{ textAlign: 'center' }}>{message}</Text>
    </View>
  );
}
