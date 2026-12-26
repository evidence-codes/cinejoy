import { isHost } from '@/features/adblock/hosts';

export const adBlockModes = ['strict', 'balanced', 'permissive', 'off'] as const;
export const externalNavigation = ['ask', 'in-app', 'block'] as const;
export const speeds = [0.75, 1, 1.25, 1.5, 2] as const;
export const sleepTimers = [0, 15, 30, 45, 60] as const;
export const subtitleModes = ['off', 'system'] as const;

export interface Settings {
  adBlockMode: (typeof adBlockModes)[number];
  /** Hosts that are never filtered. */
  allowlist: string[];
  blockPopups: boolean;
  javaScript: boolean;
  externalNavigation: (typeof externalNavigation)[number];
  wifiOnly: boolean;
  defaultSpeed: (typeof speeds)[number];
  autoResume: boolean;
  subtitles: (typeof subtitleModes)[number];
  sleepTimerMinutes: (typeof sleepTimers)[number];
}

export const defaultSettings: Settings = {
  adBlockMode: 'balanced',
  allowlist: [],
  blockPopups: true,
  javaScript: true,
  externalNavigation: 'ask',
  wifiOnly: true,
  defaultSpeed: 1,
  autoResume: true,
  subtitles: 'system',
  sleepTimerMinutes: 0,
};

const isBoolean = (v: unknown) => typeof v === 'boolean';
const oneOf = (options: readonly unknown[]) => (v: unknown) => options.includes(v);

const validators: Record<keyof Settings, (v: unknown) => boolean> = {
  adBlockMode: oneOf(adBlockModes),
  allowlist: (v) => Array.isArray(v) && v.every(isHost),
  blockPopups: isBoolean,
  javaScript: isBoolean,
  externalNavigation: oneOf(externalNavigation),
  wifiOnly: isBoolean,
  defaultSpeed: oneOf(speeds),
  autoResume: isBoolean,
  subtitles: oneOf(subtitleModes),
  sleepTimerMinutes: oneOf(sleepTimers),
};

/** Keeps each valid saved value and falls back to the default for the rest. */
export function parseSettings(json: string | null): Settings {
  let saved: unknown;
  try {
    saved = JSON.parse(json ?? '{}');
  } catch {
    return defaultSettings;
  }
  if (typeof saved !== 'object' || saved === null) return defaultSettings;
  const valid = Object.entries(saved).filter(
    ([key, value]) => Object.hasOwn(validators, key) && validators[key as keyof Settings](value),
  );
  return { ...defaultSettings, ...Object.fromEntries(valid) };
}
