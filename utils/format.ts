export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  // iOS reports storage in decimal units.
  let power = Math.min(Math.floor(Math.log10(bytes) / 3), units.length - 1);
  let value = bytes / 1000 ** power;
  if (Math.round(value) >= 1000 && power < units.length - 1) {
    power += 1;
    value /= 1000;
  }
  return `${value.toFixed(power >= 3 ? 1 : 0)} ${units[power]}`;
}

export function formatDuration(seconds: number): string {
  const minutes = Math.max(0, Math.round(seconds / 60));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/** A 0–1 ratio that stays safe when the total is unknown. */
export function ratio(part: number, total: number | null): number {
  if (!total || total <= 0) return 0;
  return Math.min(1, Math.max(0, part / total));
}
