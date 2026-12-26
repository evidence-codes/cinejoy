import { View } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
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
  cancelled: { label: 'Cancelled', icon: 'xmark.circle.fill', color: 'secondary' },
};

function describe(item: DownloadItem): string {
  if (item.status === 'failed') return item.error ?? 'Download failed';
  if (item.status === 'cancelled') return 'Cancelled';
  if (item.status === 'completed') {
    if (item.sourceKind === 'hls' && item.bytesWritten === 0) return 'Saved for offline playback';
    const parts = [formatBytes(item.bytesWritten), status.completed.label];
    if (item.durationSeconds) parts.push(formatDuration(item.durationSeconds));
    return parts.join(' • ');
  }
  if (item.sourceKind === 'hls') return `Offline stream · ${Math.round(item.progress * 100)}%`;
  const size = item.bytesTotal
    ? `${formatBytes(item.bytesWritten)} of ${formatBytes(item.bytesTotal)}`
    : formatBytes(item.bytesWritten);
  return `${size} • ${status[item.status].label}`;
}

export function DownloadRow({
  item, onPlay, onPause, onResume, onCancel, onRetry, onDelete,
}: {
  item: DownloadItem;
  onPlay?: (item: DownloadItem) => void;
  onPause?: (item: DownloadItem) => void;
  onResume?: (item: DownloadItem) => void;
  onCancel?: (item: DownloadItem) => void;
  onRetry?: (item: DownloadItem) => void;
  onDelete?: (item: DownloadItem) => void;
}) {
  const { icon, color } = status[item.status];
  const done = item.status === 'completed';
  const value = done ? ratio(item.positionSeconds, item.durationSeconds) : item.progress;
  const actions = item.status === 'completed'
    ? [{ icon: 'play.fill' as IconName, label: 'Play offline', onPress: onPlay }, { icon: 'trash' as IconName, label: 'Delete download', onPress: onDelete }]
    : item.status === 'downloading'
      ? [{ icon: 'pause.fill' as IconName, label: 'Pause download', onPress: onPause }, { icon: 'xmark' as IconName, label: 'Cancel download', onPress: onCancel }]
      : item.status === 'paused'
        ? [{ icon: 'play.fill' as IconName, label: 'Resume download', onPress: onResume }, { icon: 'xmark' as IconName, label: 'Cancel download', onPress: onCancel }]
        : [{ icon: 'arrow.clockwise' as IconName, label: 'Retry download', onPress: onRetry }, { icon: 'trash' as IconName, label: 'Delete record', onPress: onDelete }];

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
      <View style={{ width: 64, height: 84, borderRadius: radius.sm, backgroundColor: colors.elevated, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="film" size={24} color="secondary" />
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <Text variant="headline" numberOfLines={2}>{item.title}</Text>
        <Text variant="caption" color="secondary" numberOfLines={2}>{describe(item)}</Text>
        {item.status === 'downloading' && <ProgressBar value={value} label={item.sourceKind === 'hls' ? 'Stream' : 'Downloaded'} />}
        {done && value > 0 && <ProgressBar value={value} label="Watched" />}
      </View>
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={22} color={color} />
        {actions.map((action) => action.onPress && (
          <IconButton key={action.label} icon={action.icon} label={action.label} onPress={() => action.onPress?.(item)} />
        ))}
      </View>
    </View>
  );
}
