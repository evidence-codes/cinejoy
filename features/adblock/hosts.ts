const HOST = /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/;

export const isHost = (value: unknown): value is string => typeof value === 'string' && value.length <= 253 && HOST.test(value);

/** Turns typed text such as "https://www.Example.com/page" into "example.com". */
export function toHost(input: string): string | null {
  const text = input.trim();
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    return isHost(host) ? host : null;
  } catch {
    return null;
  }
}

/** True when the host or any parent domain is in the set. */
export function matchesHost(host: string, set: ReadonlySet<string>): boolean {
  for (let h = host; h; h = h.includes('.') ? h.slice(h.indexOf('.') + 1) : '') {
    if (set.has(h)) return true;
  }
  return false;
}
