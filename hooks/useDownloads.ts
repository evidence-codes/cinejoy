import { useEffect, useSyncExternalStore } from 'react';
import type { DownloadItem } from '@/types/media';
import { listDownloads } from '@/services/storage/downloads';

const listeners = new Set<() => void>();
let snapshot: DownloadItem[] = [];
let loaded = false;
let loading: Promise<void> | undefined;

function emit() { listeners.forEach((notify) => notify()); }
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function getSnapshot() { return snapshot; }

export async function refreshDownloads() {
  if (!loaded) {
    loading ??= (async () => {
      const { reconcileNativeDownloads } = await import('@/services/downloads/manager');
      await reconcileNativeDownloads();
      snapshot = await listDownloads();
      loaded = true;
      emit();
    })().finally(() => { loading = undefined; });
    await loading;
    return;
  }
  snapshot = await listDownloads();
  emit();
}

export function useDownloads(): DownloadItem[] {
  const items = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  useEffect(() => { if (!loaded) void refreshDownloads(); }, []);
  return items;
}
