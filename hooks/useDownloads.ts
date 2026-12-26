import { useSyncExternalStore } from 'react';
import type { DownloadItem } from '@/types/media';

// Phase 4 replaces this in-memory list with the SQLite-backed download store.
const none: DownloadItem[] = [];
let samples = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setSampleData(on: boolean) {
  samples = __DEV__ && on;
  listeners.forEach((notify) => notify());
}

export const useSampleData = () => useSyncExternalStore(subscribe, () => samples);

export function useDownloads(): DownloadItem[] {
  const on = useSampleData();
  // The require sits behind __DEV__ so release bundles leave the samples out.
  if (__DEV__ && on) return (require('@/dev/fixtures') as typeof import('@/dev/fixtures')).fixtures;
  return none;
}
