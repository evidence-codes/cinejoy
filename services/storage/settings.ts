import Storage from 'expo-sqlite/kv-store';
import { parseSettings, type Settings } from '@/features/settings/schema';

const KEY = 'settings.v1';

export const loadSettings = (): Settings => parseSettings(Storage.getItemSync(KEY));
export const saveSettings = (settings: Settings) => Storage.setItemSync(KEY, JSON.stringify(settings));
