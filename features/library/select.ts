import { ratio } from '@/utils/format';
import type { DownloadItem } from '@/types/media';

const FINISHED_AT = 0.95;

const byLastWatched = (a: DownloadItem, b: DownloadItem) => (b.lastWatchedAt ?? 0) - (a.lastWatchedAt ?? 0);

export function selectLibrary(items: readonly DownloadItem[]) {
  const saved = items.filter((d) => d.status === 'completed');
  const history = saved.filter((d) => d.lastWatchedAt !== null).sort(byLastWatched);
  const isFinished = (d: DownloadItem) => ratio(d.positionSeconds, d.durationSeconds) >= FINISHED_AT;
  return {
    saved,
    history,
    continueWatching: history.filter((d) => d.positionSeconds > 0 && !isFinished(d)),
    finished: history.filter(isFinished),
  };
}
