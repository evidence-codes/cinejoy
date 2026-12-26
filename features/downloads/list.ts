import type { DownloadItem } from '@/types/media';

export type DownloadFilter = 'all' | 'active' | 'completed';
export type DownloadSort = 'newest' | 'title' | 'size';

export const isActive = (d: DownloadItem) => ['queued', 'downloading', 'paused'].includes(d.status);

export function selectDownloads(
  items: readonly DownloadItem[],
  { filter, sort, query }: { filter: DownloadFilter; sort: DownloadSort; query: string },
): DownloadItem[] {
  const needle = query.trim().toLocaleLowerCase();
  return items
    .filter((d) => filter === 'all' || (filter === 'active' ? isActive(d) : d.status === 'completed'))
    .filter((d) => d.title.toLocaleLowerCase().includes(needle))
    .sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title);
      if (sort === 'size') return (b.bytesTotal ?? b.bytesWritten) - (a.bytesTotal ?? a.bytesWritten);
      return b.createdAt - a.createdAt;
    });
}
