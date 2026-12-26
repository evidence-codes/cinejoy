export type DownloadStatus = 'queued' | 'downloading' | 'paused' | 'completed' | 'failed';

export interface DownloadItem {
  id: string;
  title: string;
  sourceUrl: string;
  status: DownloadStatus;
  bytesWritten: number;
  /** Null when the server does not report a size. */
  bytesTotal: number | null;
  durationSeconds: number | null;
  positionSeconds: number;
  /** Epoch milliseconds. */
  createdAt: number;
  lastWatchedAt: number | null;
  error: string | null;
}
