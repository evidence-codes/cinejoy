import { isHost, matchesHost, toHost } from '@/features/adblock/hosts';
import { listedHosts, popupHosts, trackerHosts } from '@/features/adblock/lists/network';
import { adHostMatcher, cosmeticRules, hostPattern, networkRules } from '@/features/adblock/rules';
import { parseSettings } from '@/features/settings/schema';

test('host patterns match subdomains but not lookalikes', () => {
  const re = new RegExp(hostPattern('ads.com'));
  expect(re.test('https://ads.com/x')).toBe(true);
  expect(re.test('http://a.b.ads.com:80/x')).toBe(true);
  expect(re.test('https://notads.com/x')).toBe(false);
  expect(re.test('https://ads.com.site.org/x')).toBe(false);
  expect(re.test('https://site.org/?u=https://ads.com/')).toBe(false);
});

test('modes block progressively more', () => {
  const size = (mode: Parameters<typeof networkRules>[0]) => networkRules(mode, []).length;
  expect(size('off')).toBe(0);
  expect(size('permissive')).toBe(popupHosts.length);
  expect(size('balanced')).toBeGreaterThan(3000);
  expect(size('strict')).toBeGreaterThan(size('balanced'));
  expect(cosmeticRules('permissive', [])).toEqual([]);
  expect(networkRules('off', ['a.com'])).toEqual([]);
});

test('the allowlist comes last and wins', () => {
  const rules = networkRules('balanced', ['doubleclick.net']);
  expect(rules.slice(-2).map((r) => r.action.type)).toEqual(['ignore-previous-rules', 'ignore-previous-rules']);
  expect(cosmeticRules('balanced', ['a.com']).at(-1)?.trigger['if-domain']).toEqual(['*a.com']);
  expect(adHostMatcher('balanced', [])('ad.doubleclick.net')).toBe(true);
  expect(adHostMatcher('balanced', ['doubleclick.net'])('ad.doubleclick.net')).toBe(false);
  expect(adHostMatcher('off', [])('doubleclick.net')).toBe(false);
});

test('lists hold only plain hosts and leave shared infrastructure alone', () => {
  const all = new Set([...listedHosts, ...popupHosts, ...trackerHosts]);
  for (const host of all) expect(isHost(host)).toBe(true);
  for (const host of ['cinejoy.pk', 'fonts.gstatic.com', 'fonts.googleapis.com', 'image.tmdb.org', 'www.youtube.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com']) {
    expect(matchesHost(host, all)).toBe(false);
  }
});

test('typed sites are cleaned up or refused', () => {
  expect(toHost(' https://www.Example.com/page?q=1 ')).toBe('example.com');
  expect(toHost('sub.example.co.uk')).toBe('sub.example.co.uk');
  for (const bad of ['', 'com', 'a b.com', 'javascript:alert(1)', '*.x.com', '"],"x']) expect(toHost(bad)).toBeNull();
});

test('a damaged saved allowlist is discarded', () => {
  expect(parseSettings('{"allowlist":["a.com"]}').allowlist).toEqual(['a.com']);
  expect(parseSettings('{"allowlist":["a.com","\\"]"]}').allowlist).toEqual([]);
});
