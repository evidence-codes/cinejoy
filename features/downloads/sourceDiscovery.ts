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

/** Scan sources exposed by the page DOM and its public resource timing entries. */
export const exposedMediaSourcesScript = `
(() => {
  const scan = () => {
    const values = [];
    document.querySelectorAll('video').forEach((video) => {
      if (video.currentSrc) values.push({ src: video.currentSrc });
      video.querySelectorAll('source').forEach((source) => {
        if (source.src) values.push({
          src: source.src, type: source.type, label: source.label,
          quality: source.getAttribute('data-quality') || source.getAttribute('label')
        });
      });
    });
    performance.getEntriesByType('resource').forEach((entry) => {
      const src = entry.name;
      if (/\.(mp4|m4v|mov|webm|m3u8)(?:$|[?#])/i.test(src)) values.push({ src });
    });
    window.ReactNativeWebView?.postMessage(JSON.stringify({
      type: 'CINEJOY_MEDIA_SOURCES', title: document.title, sources: values
    }));
  };
  scan();
  document.querySelectorAll('video').forEach((video) => {
    video.addEventListener('loadedmetadata', scan, { once: true });
    video.addEventListener('emptied', scan);
  });
  const observer = new MutationObserver(scan);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.setTimeout(() => observer.disconnect(), 12000);
  return true;
})();
`;
