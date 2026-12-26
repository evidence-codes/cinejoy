import { Directory, File, Paths } from 'expo-file-system';
import type { DownloadItem, VideoSource } from '@/types/media';
import { patchDownload, removeDownload, upsertDownload } from '@/services/storage/downloads';

const mediaDirectory = new Directory(Paths.document, 'CineJoyMedia');

function ensureDirectory() {
  if (!mediaDirectory.exists) mediaDirectory.create({ intermediates: true, idempotent: true });
}

function safeName(title: string, id: string) {
  const base = title.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);
  return `${base || 'video'}-${id.slice(0, 8)}.mp4`;
}

const active = new Map<string, ReturnType<typeof File.downloadFileAsync>>();

export async function startDirectDownload(source: VideoSource, title: string): Promise<DownloadItem> {
  if (source.kind !== 'file') throw new Error('This stream type needs the native HLS offline module and is not yet enabled.');
  const url = new URL(source.url);
  if (url.protocol !== 'https:') throw new Error('Only HTTPS media downloads are supported.');
  if (!/\\.(mp4|m4v|mov|webm)(?:$|[?#])/i.test(url.href)) throw new Error('This source is not a supported direct video file.');

  ensureDirectory();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const destination = new File(mediaDirectory, safeName(title, id));
  const item: DownloadItem = {
    id, title, sourceUrl: source.url, localUri: null, sourceKind: source.kind,
    status: 'queued', bytesWritten: 0, bytesTotal: null, durationSeconds: null,
    positionSeconds: 0, createdAt: Date.now(), lastWatchedAt: null, error: null,
  };
  await upsertDownload(item);
  try {
    await patchDownload(id, { status: 'downloading' });
    const task = File.downloadFileAsync(source.url, destination, {
      idempotent: true,
      // Expo's file download API writes a completed file; progress events and
      // OS background transfer restoration require the native URLSession module.
    });
    active.set(id, task);
    const downloaded = await task;
    active.delete(id);
    const info = downloaded.info();
    if (!info.exists || info.size === 0) throw new Error('The server returned an empty or missing file.');
    const completed = {
      ...item, status: 'completed' as const, localUri: downloaded.uri,
      bytesWritten: info.size, bytesTotal: info.size, error: null,
    };
    await upsertDownload(completed);
    return completed;
  } catch (error) {
    active.delete(id);
    const message = error instanceof Error ? error.message : 'Download failed.';
    await patchDownload(id, { status: 'failed', error: message });
    throw error;
  }
}

export async function deleteDownloadedMedia(item: DownloadItem): Promise<void> {
  if (item.localUri) {
    const file = new File(item.localUri);
    if (file.exists) file.delete();
  }
  await removeDownload(item.id);
}
