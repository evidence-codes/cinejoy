import { useSyncExternalStore } from 'react';
import type { Settings } from '@/features/settings/schema';
import { loadSettings, saveSettings } from '@/services/storage/settings';

let current: Settings | undefined;
const listeners = new Set<() => void>();

const read = () => (current ??= loadSettings());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function updateSettings(patch: Partial<Settings>) {
  const next = { ...read(), ...patch };
  saveSettings(next);
  current = next;
  listeners.forEach((notify) => notify());
}

export const useSettings = () => useSyncExternalStore(subscribe, read);
