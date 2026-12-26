import type { Settings } from '@/features/settings/schema';
import { matchesHost } from './hosts';
import { adSelectors, strictSelectors } from './lists/cosmetic';
import { listedHosts, popupHosts, strictPatterns, trackerHosts } from './lists/network';

export type FilterMode = Settings['adBlockMode'];

/** The parts of WebKit's content rule format that this app uses. */
interface Rule {
  trigger: { 'url-filter': string; 'load-type'?: ['third-party']; 'if-domain'?: string[] };
  action: { type: 'block' | 'ignore-previous-rules' } | { type: 'css-display-none'; selector: string };
}

/** Matches the host and its subdomains, but not lookalikes that merely end with it. */
export const hostPattern = (host: string) => `^https?://([^/]+\\.)?${host.replace(/\./g, '\\.')}[:/]`;

function blockedHosts(mode: FilterMode): Set<string> {
  if (mode === 'off') return new Set();
  if (mode === 'permissive') return new Set(popupHosts);
  return new Set([...popupHosts, ...trackerHosts, ...listedHosts]);
}

/** Skips filtering on a page of any allowed site. Must come after the rules it cancels. */
const allowPages = (allowlist: readonly string[]): Rule[] =>
  allowlist.length === 0
    ? []
    : [{ trigger: { 'url-filter': '.*', 'if-domain': allowlist.map((h) => `*${h}`) }, action: { type: 'ignore-previous-rules' } }];

export function networkRules(mode: FilterMode, allowlist: readonly string[]): Rule[] {
  const block = (filter: string): Rule => ({
    trigger: { 'url-filter': filter, 'load-type': ['third-party'] },
    action: { type: 'block' },
  });
  const rules = [...blockedHosts(mode)].map((host) => block(hostPattern(host)));
  if (mode === 'strict') rules.push(...strictPatterns.map(block));
  if (rules.length === 0) return [];
  const allowRequests = allowlist.map((host): Rule => ({
    trigger: { 'url-filter': hostPattern(host) },
    action: { type: 'ignore-previous-rules' },
  }));
  return [...rules, ...allowRequests, ...allowPages(allowlist)];
}

export function cosmeticRules(mode: FilterMode, allowlist: readonly string[]): Rule[] {
  if (mode === 'off' || mode === 'permissive') return [];
  const selectors = mode === 'strict' ? [...adSelectors, ...strictSelectors] : adSelectors;
  return [
    { trigger: { 'url-filter': '.*' }, action: { type: 'css-display-none', selector: selectors.join(', ') } },
    ...allowPages(allowlist),
  ];
}

/** Decides whether a popup or link leads to an ad host. */
export function adHostMatcher(mode: FilterMode, allowlist: readonly string[]): (host: string) => boolean {
  const blocked = blockedHosts(mode);
  const allowed = new Set(allowlist);
  return (host) => matchesHost(host, blocked) && !matchesHost(host, allowed);
}
