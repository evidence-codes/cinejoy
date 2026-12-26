import { View } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';
import { Text } from '@/components/Text';
import type { DownloadItem, DownloadStatus } from '@/types/media';
import { formatBytes, formatDuration, ratio } from '@/utils/format';
import { colors, radius, space, type ColorName } from '@/utils/theme';

const status: Record<DownloadStatus, { label: string; icon: IconName; color: ColorName }> = {
  queued: { label: 'Waiting', icon: 'clock', color: 'secondary' },
  downloading: { label: 'Downloading', icon: 'arrow.down.circle.fill', color: 'accent' },
  paused: { label: 'Paused', icon: 'pause.circle.fill', color: 'secondary' },
  completed: { label: 'Completed', icon: 'checkmark.circle.fill', color: 'success' },
  failed: { label: 'Failed', icon: 'exclamationmark.circle.fill', color: 'accent' },
};

function describe(item: DownloadItem): string {
  if (item.status === 'failed') return item.error ?? 'Download failed';
  if (item.status === 'completed') {
    const parts = [formatBytes(item.bytesWritten), status.completed.label];
    if (item.durationSeconds) parts.push(formatDuration(item.durationSeconds));
    return parts.join(' • ');
  }
  const size = item.bytesTotal
    ? `${formatBytes(item.bytesWritten)} of ${formatBytes(item.bytesTotal)}`
    : formatBytes(item.bytesWritten);
  return `${size} • ${status[item.status].label}`;
}

export function DownloadRow({ item }: { item: DownloadItem }) {
  const { icon, color } = status[item.status];
  const done = item.status === 'completed';
  const value = done ? ratio(item.positionSeconds, item.durationSeconds) : ratio(item.bytesWritten, item.bytesTotal);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
      <View style={{ width: 64, height: 84, borderRadius: radius.sm, backgroundColor: colors.elevated, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="film" size={24} color="secondary" />
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <Text variant="headline" numberOfLines={2}>{item.title}</Text>
        <Text variant="caption" color="secondary">{describe(item)}</Text>
        {(!done || value > 0) && <ProgressBar value={value} label={done ? 'Watched' : 'Downloaded'} />}
      </View>
      <Icon name={icon} size={24} color={color} />
    </View>
  );
}
