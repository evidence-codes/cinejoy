import { useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { IconButton } from '@/components/IconButton';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { SearchField } from '@/components/SearchField';
import { Text } from '@/components/Text';
import { DownloadRow } from '@/features/downloads/DownloadRow';
import { isActive, selectDownloads, type DownloadFilter, type DownloadSort } from '@/features/downloads/list';
import {
  cancelDownload, deleteDownloadedMedia, pauseDownload, playDownloadedMedia,
  retryDownload, resumeDownload,
} from '@/services/downloads/manager';
import { useDownloads } from '@/hooks/useDownloads';
import { useStorageSpace } from '@/hooks/useStorageSpace';
import { choose } from '@/utils/choose';
import { formatBytes, ratio } from '@/utils/format';
import { colors, radius, space } from '@/utils/theme';

const sorts: { label: string; value: DownloadSort }[] = [
  { label: 'Newest', value: 'newest' },
  { label: 'Title', value: 'title' },
  { label: 'Size', value: 'size' },
];

export default function DownloadsScreen() {
  const items = useDownloads();
  const { free, total } = useStorageSpace();
  const [filter, setFilter] = useState<DownloadFilter>('all');
  const [sort, setSort] = useState<DownloadSort>('newest');
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');

  const visible = selectDownloads(items, { filter, sort, query });
  const active = items.filter(isActive).length;
  const filters: { label: string; value: DownloadFilter }[] = [
    { label: 'All', value: 'all' },
    { label: active ? `In progress (${active})` : 'In progress', value: 'active' },
    { label: 'Completed', value: 'completed' },
  ];

  const toggleSearch = () => { setSearching(!searching); setQuery(''); };
  const confirmDelete = (item: (typeof items)[number]) => Alert.alert(
    'Delete download?', `${item.title} will be removed from this iPhone.`,
    [{ text: 'Keep', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => void deleteDownloadedMedia(item) }],
  );

  return (
    <Screen
      title="Downloads"
      actions={items.length > 0 && (
        <>
          <IconButton icon={searching ? 'xmark' : 'magnifyingglass'} label={searching ? 'Close search' : 'Search downloads'} onPress={toggleSearch} />
          <IconButton icon="arrow.up.arrow.down" label="Sort downloads" onPress={() => choose('Sort by', sorts, setSort)} />
        </>
      )}
    >
      {searching && <SearchField onChange={setQuery} placeholder="Search downloads" />}
      {items.length === 0 ? (
        <EmptyState icon="arrow.down.circle" title="No downloads yet" message="Videos you save for offline viewing will appear here." />
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
            {filters.map(({ label, value }) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: filter === value }}
                onPress={() => setFilter(value)}
                style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: filter === value ? colors.accent : colors.elevated }}
              >
                <Text variant="callout">{label}</Text>
              </Pressable>
            ))}
          </ScrollView>
          {visible.length > 0 ? (
            <View>{visible.map((item) => <DownloadRow key={item.id} item={item}
              onPlay={(d) => void playDownloadedMedia(d)}
              onPause={(d) => void pauseDownload(d)}
              onResume={(d) => void resumeDownload(d)}
              onCancel={(d) => void cancelDownload(d)}
              onRetry={(d) => void retryDownload(d)}
              onDelete={confirmDelete}
            />)}</View>
          ) : (
            <EmptyState icon="magnifyingglass" title="Nothing matches" message="Try another search or filter." />
          )}
        </>
      )}
      <Card style={{ padding: space.lg, gap: space.md }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.sm }}>
          <Text variant="callout">iPhone storage</Text>
          <Text variant="callout" color="secondary">{formatBytes(free)} free of {formatBytes(total)}</Text>
        </View>
        <ProgressBar value={ratio(total - free, total)} label="Storage used" />
      </Card>
    </Screen>
  );
}
