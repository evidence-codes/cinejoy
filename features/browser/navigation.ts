import type { Settings } from '@/features/settings/schema';

export interface NavigationRequest {
  url: string;
  isTopFrame: boolean;
  /** WebKit's type: click, formsubmit, backforward, reload, formresubmit or other. */
  navigationType: string;
}

export type Decision =
  | { action: 'allow' }
  /** Stop, and let the person choose where to open it. */
  | { action: 'ask' }
  /** Stop, and hand over to another app such as Mail or Phone. */
  | { action: 'system' }
  /** Stop. The notice may say so, and may offer to open it anyway. */
  | { action: 'block'; notice: 'none' | 'plain' | 'open' };

export interface Policy extends Pick<Settings, 'blockPopups' | 'externalNavigation'> {
  /** Hosts that load without asking: the site and any the person approved. */
  trustedHosts: ReadonlySet<string>;
  isAdHost: (host: string) => boolean;
}

const systemSchemes = new Set(['tel:', 'mailto:', 'sms:']);
const embeddedSchemes = new Set(['http:', 'https:', 'about:', 'blob:', 'data:']);
const silentBlock: Decision = { action: 'block', notice: 'none' };

function parse(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

const isWeb = (url: URL) => url.protocol === 'https:' || url.protocol === 'http:';

export function hostOf(url: string): string {
  const parsed = parse(url);
  return parsed && isWeb(parsed) ? parsed.hostname.replace(/^www\./, '') : '';
}

export function isTrusted(url: string, trusted: ReadonlySet<string>): boolean {
  const host = hostOf(url);
  return host !== '' && [...trusted].some((t) => host === t || host.endsWith(`.${t}`));
}

function decideExternal(policy: Policy): Decision {
  if (policy.externalNavigation === 'in-app') return { action: 'allow' };
  if (policy.externalNavigation === 'ask') return { action: 'ask' };
  return silentBlock;
}

export function decideNavigation(request: NavigationRequest, policy: Policy): Decision {
  const url = parse(request.url);
  if (!url) return silentBlock;
  // Embedded players live on other hosts, so frames may load any web content.
  if (!request.isTopFrame) return embeddedSchemes.has(url.protocol) ? { action: 'allow' } : silentBlock;
  if (request.url === 'about:blank') return { action: 'allow' };
  if (systemSchemes.has(url.protocol)) return request.navigationType === 'click' ? { action: 'system' } : silentBlock;
  if (!isWeb(url)) return silentBlock;
  if (isTrusted(request.url, policy.trustedHosts)) return { action: 'allow' };
  // A tap deserves an explanation. Scripted ad jumps are dropped quietly.
  if (policy.isAdHost(hostOf(request.url))) return { action: 'block', notice: request.navigationType === 'click' ? 'plain' : 'none' };
  if (request.navigationType === 'backforward' || request.navigationType === 'reload') return { action: 'allow' };
  // Scripts cause every other type, which is how ad redirects take over a page.
  if (request.navigationType !== 'click' && policy.blockPopups) return { action: 'block', notice: 'open' };
  return decideExternal(policy);
}

/** Popups never get their own WebView. "allow" means load in the current page. */
export function decidePopup(target: string, policy: Policy): Decision {
  const url = parse(target);
  if (!url || !isWeb(url)) return silentBlock;
  if (isTrusted(target, policy.trustedHosts)) return { action: 'allow' };
  if (policy.isAdHost(hostOf(target))) return silentBlock;
  if (policy.blockPopups) return { action: 'block', notice: 'open' };
  return decideExternal(policy);
}
