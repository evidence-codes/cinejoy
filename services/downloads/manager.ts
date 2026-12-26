import { Directory, File } from 'expo-file-system';
import type { DownloadItem, VideoSource } from '@/types/media';
import { patchDownload, removeDownload, upsertDownload } from '@/services/storage/downloads';
import { downloadEvents, nativeDownloads } from './native';

let eventsAttached = false;

function attachNativeEvents() {
  if (eventsAttached) return;
  eventsAttached = true;
  downloadEvents.onProgress((event) => {
    void patchDownload(event.id, {
      status: 'downloading',
      bytesWritten: event.bytesWritten ?? 0,
      bytesTotal: event.bytesTotal ?? null,
      progress: typeof event.progress === 'number'
        ? event.progress
        : event.bytesTotal && event.bytesTotal > 0
          ? Math.min(1, event.bytesWritten / event.bytesTotal)
          : 0,
    }).then(refreshDownloads);
  });
  downloadEvents.onCompleted((event) => {
    void patchDownload(event.id, {
      status: 'completed', localUri: event.localUri, sourceKind: event.sourceKind,
      bytesWritten: event.bytesWritten ?? 0, bytesTotal: event.bytesTotal ?? null,
      progress: 1, error: null,
    }).then(refreshDownloads);
  });
  downloadEvents.onFailed((event) => {
    void patchDownload(event.id, { status: 'failed', error: event.message }).then(refreshDownloads);
  });
  downloadEvents.onCancelled((event) => {
    void patchDownload(event.id, { status: 'cancelled', error: null }).then(refreshDownloads);
  });
  downloadEvents.onPlaybackProgress((event) => {
    void patchDownload(event.id, {
      positionSeconds: event.positionSeconds,
      durationSeconds: event.durationSeconds ?? null,
      lastWatchedAt: event.lastWatchedAt,
    }).then(refreshDownloads);
  });
}

async function refreshDownloads() {
  const { refreshDownloads: refresh } = await import('@/hooks/useDownloads');
  await refresh();
}

function safeName(title: string, id: string) {
  const base = title.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);
  return `${base || 'video'}-${id.slice(0, 8)}`;
}

function validateSource(source: VideoSource) {
  if (!source.url || source.url.length > 4096) throw new Error('Invalid media URL.');
  let url: URL;
  try { url = new URL(source.url); } catch { throw new Error('Invalid media URL.'); }
  if (!url.hostname || url.username || url.password) throw new Error('Media URL must have a valid host and no embedded credentials.');
  if (source.kind !== 'file' && source.kind !== 'hls') throw new Error('Unsupported media source type.');
  if (url.protocol !== 'https:') throw new Error('Only HTTPS media downloads are supported.');
  if (source.kind === 'file' && !/\.(mp4|m4v|mov|webm)(?:$|[?#])/i.test(url.href) && !source.mimeType?.toLowerCase().startsWith('video/')) {
    throw new Error('This source is not a supported direct video file.');
  }
  if (source.kind === 'hls' && !/\.m3u8(?:$|[?#])/i.test(url.href) && !source.mimeType?.toLowerCase().includes('mpegurl') && !source.mimeType?.toLowerCase().includes('m3u8')) {
    throw new Error('This source is not a supported HLS manifest.');
  }
}

export async function startDownload(source: VideoSource, title: string): Promise<DownloadItem> {
  validateSource(source);
  attachNativeEvents();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const { listDownloads } = await import('@/services/storage/downloads');
  const existing = await listDownloads();
  if (existing.some((item) => item.sourceUrl === source.url && (item.status === 'queued' || item.status === 'downloading' || item.status === 'completed'))) {
    throw new Error('This source is already downloading or saved in your library.');
  }
  const item: DownloadItem = {
    id, title, sourceUrl: source.url, localUri: null, sourceKind: source.kind,
    status: 'queued', progress: 0, bytesWritten: 0, bytesTotal: null, durationSeconds: null,
    positionSeconds: 0, createdAt: Date.now(), lastWatchedAt: null, error: null,
  };
  await upsertDownload(item);
  try {
    if (source.kind === 'file') await nativeDownloads.startDirect(id, source.url, safeName(title, id));
    else await nativeDownloads.startHLS(id, source.url, safeName(title, id));
    await patchDownload(id, { status: 'downloading' });
    await refreshDownloads();
    return {...item, status: 'downloading'};
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to start download.';
    await patchDownload(id, { status: 'failed', error: message });
    await refreshDownloads();
    throw error;
  }
}

export async function cancelDownload(item: DownloadItem): Promise<void> {
  await nativeDownloads.cancel(item.id);
  await patchDownload(item.id, { status: 'cancelled' });
  await refreshDownloads();
}

export async function pauseDownload(item: DownloadItem): Promise<void> {
  await nativeDownloads.pause(item.id);
  await patchDownload(item.id, { status: 'paused' });
  await refreshDownloads();
}

export async function resumeDownload(item: DownloadItem): Promise<void> {
  await nativeDownloads.resume(item.id);
  await patchDownload(item.id, { status: 'downloading', error: null });
  await refreshDownloads();
}

export async function retryDownload(item: DownloadItem): Promise<DownloadItem> {
  return startDownload({
    id: item.sourceUrl, url: item.sourceUrl, kind: item.sourceKind,
    label: item.sourceKind === 'hls' ? 'HLS stream' : 'Direct video',
    mimeType: item.sourceKind === 'hls' ? 'application/vnd.apple.mpegurl' : 'video/mp4',
  }, item.title);
}

export async function playDownloadedMedia(item: DownloadItem): Promise<void> {
  if (item.status !== 'completed' || !item.localUri) throw new Error('This download is not ready to play.');
  attachNativeEvents();
  await nativeDownloads.playOffline(item.id, item.localUri, item.positionSeconds);
}

export async function deleteDownloadedMedia(item: DownloadItem): Promise<void> {
  if (item.status === 'downloading' || item.status === 'queued' || item.status === 'paused') {
    await nativeDownloads.cancel(item.id).catch(() => undefined);
  }
  if (item.localUri) {
    const directory = new Directory(item.localUri);
    const file = new File(item.localUri);
    if (directory.exists) directory.delete();
    else if (file.exists) file.delete();
  }
  await removeDownload(item.id);
  await refreshDownloads();
}

export async function reconcileNativeDownloads(): Promise<void> {
  attachNativeEvents();
  const active = new Set(await nativeDownloads.activeDownloads());
  const { listDownloads } = await import('@/services/storage/downloads');
  for (const item of await listDownloads()) {
    if (item.status === 'downloading' || item.status === 'queued') {
      if (active.has(item.id)) await patchDownload(item.id, { status: 'downloading' });
      else await patchDownload(item.id, { status: 'failed', error: 'Transfer is no longer active. Retry to download again.' });
    }
  }
}

attachNativeEvents();
