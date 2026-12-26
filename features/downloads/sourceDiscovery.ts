import type { VideoSource } from '@/types/media';

const MEDIA_EXTENSIONS = /\.(mp4|m4v|mov|webm)(?:$|[?#])/i;
const HLS_EXTENSION = /\.m3u8(?:$|[?#])/i;

export function parseExposedVideoSources(raw: unknown, pageUrl: string): VideoSource[] {
  if (!Array.isArray(raw)) return [];
  let page: URL;
  try { page = new URL(pageUrl); } catch { return []; }
  if (page.protocol !== 'https:') return [];

  const seen = new Set<string>();
  const sources: VideoSource[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    if (typeof item.src !== 'string' || item.src.length > 4096) continue;
    let url: URL;
    try { url = new URL(item.src, page); } catch { continue; }
    if (url.protocol !== 'https:' || seen.has(url.href)) continue;
    const mime = typeof item.type === 'string' ? item.type.toLowerCase() : '';
    const kind = MEDIA_EXTENSIONS.test(url.href) || mime.startsWith('video/') ? 'file'
      : HLS_EXTENSION.test(url.href) || mime.includes('mpegurl') || mime.includes('m3u8') ? 'hls'
      : null;
    if (!kind) continue;
    seen.add(url.href);
    sources.push({
      id: url.href, url: url.href, kind,
      label: typeof item.label === 'string' ? item.label.slice(0, 80) : (kind === 'hls' ? 'HLS stream' : 'Direct video'),
      mimeType: typeof item.type === 'string' ? item.type : undefined,
      quality: typeof item.quality === 'string' ? item.quality.slice(0, 32) : undefined,
    });
  }
  return sources;
}

/** Repeatedly inspect media URLs already exposed to the page (no DRM/player bypass). */
export const exposedMediaSourcesScript = `
(() => {
  const key = '__cinejoyMediaScanner';
  if (window[key]?.stop) window[key].stop();

  const found = new Map();
  let observer;
  let interval;
  let stopped = false;
  let scheduled = false;

  const add = (src, details = {}) => {
    if (typeof src !== 'string' || !src || src.length > 4096) return;
    if (!/^https?:\\/\\//i.test(src) && !src.startsWith('/')) return;
    found.set(src, { src, ...details });
  };

  const scan = () => {
    if (stopped || !document.documentElement) return;
    document.querySelectorAll('video,audio').forEach((media) => {
      add(media.currentSrc);
      add(media.src);
      media.querySelectorAll('source').forEach((source) => add(source.src, {
        type: source.type, label: source.label,
        quality: source.getAttribute('data-quality') || source.getAttribute('label')
      }));
    });
    document.querySelectorAll('source').forEach((source) => add(source.src, {
      type: source.type, label: source.label,
      quality: source.getAttribute('data-quality') || source.getAttribute('label')
    }));
    performance.getEntriesByType('resource').forEach((entry) => {
      if (/\\.(mp4|m4v|mov|webm|m3u8)(?:$|[?#])/i.test(entry.name)) add(entry.name);
    });
    window.ReactNativeWebView?.postMessage(JSON.stringify({
      type: 'CINEJOY_MEDIA_SOURCES', title: document.title, sources: Array.from(found.values())
    }));
  };

  const scheduleScan = () => {
    if (scheduled || stopped) return;
    scheduled = true;
    window.setTimeout(() => { scheduled = false; scan(); }, 250);
  };
  document.addEventListener('play', scheduleScan, true);
  document.addEventListener('loadedmetadata', scheduleScan, true);
  document.addEventListener('canplay', scheduleScan, true);
  document.addEventListener('emptied', scheduleScan, true);
  observer = new MutationObserver(scheduleScan);
  observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  scan();
  interval = window.setInterval(scan, 1800);
  const stop = () => {
    stopped = true;
    if (interval) window.clearInterval(interval);
    observer?.disconnect();
    document.removeEventListener('play', scheduleScan, true);
    document.removeEventListener('loadedmetadata', scheduleScan, true);
    document.removeEventListener('canplay', scheduleScan, true);
    document.removeEventListener('emptied', scheduleScan, true);
  };
  window[key] = { stop };
  window.setTimeout(stop, 30000);
  return true;
})();
`;
