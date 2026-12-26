import { View } from 'react-native';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { DownloadRow } from '@/features/downloads/DownloadRow';
import { selectLibrary } from '@/features/library/select';
import { useDownloads } from '@/hooks/useDownloads';

export default function LibraryScreen() {
  const { saved, history, continueWatching, finished } = selectLibrary(useDownloads());
  const shelves = [
    { title: 'Continue Watching', items: continueWatching },
    { title: 'Recently Finished', items: finished },
    { title: 'Watch History', items: history },
    { title: 'Saved Videos', items: saved },
  ].filter((shelf) => shelf.items.length > 0);

  return (
    <Screen title="Library">
      {shelves.length === 0 && (
        <EmptyState icon="play.rectangle.on.rectangle" title="Your library is empty" message="Saved videos and your watch history will appear here, even without a connection." />
      )}
      {shelves.map(({ title, items }) => (
        <View key={title}>
          <Text variant="title" accessibilityRole="header">{title}</Text>
          {items.map((item) => <DownloadRow key={item.id} item={item} />)}
        </View>
      ))}
    </Screen>
  );
}
