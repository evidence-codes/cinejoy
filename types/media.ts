export type DownloadStatus = 'queued' | 'downloading' | 'paused' | 'completed' | 'failed' | 'cancelled';
export type VideoSourceKind = 'file' | 'hls';

export interface VideoSource {
  id: string;
  url: string;
  kind: VideoSourceKind;
  label: string;
  mimeType?: string;
  quality?: string;
}

export interface DownloadItem {
  id: string;
  title: string;
  sourceUrl: string;
  localUri: string | null;
  sourceKind: VideoSourceKind;
  status: DownloadStatus;
  progress: number;
  bytesWritten: number;
  bytesTotal: number | null;
  durationSeconds: number | null;
  positionSeconds: number;
  createdAt: number;
  lastWatchedAt: number | null;
  error: string | null;
}
