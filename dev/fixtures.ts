// Layout samples for development only. Titles are Blender Foundation open films.
import type { DownloadItem } from '@/types/media';

const base = { positionSeconds: 0, lastWatchedAt: null, error: null, sourceUrl: 'https://example.com/sample.mp4' };
const day = 86_400_000;
const start = Date.UTC(2026, 11, 20);

export const fixtures: DownloadItem[] = [
  { ...base, id: 'f1', title: 'Sintel', status: 'downloading', bytesWritten: 310e6, bytesTotal: 720e6, durationSeconds: 888, createdAt: start },
  { ...base, id: 'f2', title: 'Spring', status: 'paused', bytesWritten: 120e6, bytesTotal: 460e6, durationSeconds: 464, createdAt: start - day },
  { ...base, id: 'f3', title: 'Cosmos Laundromat', status: 'failed', bytesWritten: 40e6, bytesTotal: 590e6, durationSeconds: 730, createdAt: start - 2 * day, error: 'The connection was lost' },
  { ...base, id: 'f4', title: 'Tears of Steel', status: 'completed', bytesWritten: 738e6, bytesTotal: 738e6, durationSeconds: 734, createdAt: start - 3 * day, positionSeconds: 300, lastWatchedAt: start },
  { ...base, id: 'f5', title: 'Big Buck Bunny', status: 'completed', bytesWritten: 1.1e9, bytesTotal: 1.1e9, durationSeconds: 596, createdAt: start - 4 * day, positionSeconds: 590, lastWatchedAt: start - day },
];
