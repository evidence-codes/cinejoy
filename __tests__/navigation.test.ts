import { decideNavigation, decidePopup, hostOf, type Policy } from '@/features/browser/navigation';
import { navigateScript } from '@/services/webview/scripts';

const policy: Policy = { blockPopups: true, externalNavigation: 'ask', trustedHosts: new Set(['cinejoy.pk']), isAdHost: (h) => h === 'popads.net' };
const go = (url: string, navigationType = 'click', isTopFrame = true, p = policy) =>
  decideNavigation({ url, navigationType, isTopFrame }, p).action;

test('the site and its subdomains load however they are reached', () => {
  expect(go('https://cinejoy.pk/movie/1', 'other')).toBe('allow');
  expect(go('https://www.cinejoy.pk/')).toBe('allow');
  expect(go('https://cdn.cinejoy.pk/', 'other')).toBe('allow');
});

test('lookalike hosts are not trusted', () => {
  for (const url of ['https://evilcinejoy.pk/', 'https://cinejoy.pk.evil.com/', 'https://cinejoy.pk@evil.com/']) {
    expect(go(url, 'other')).toBe('block');
  }
});

test('external links follow the setting, and scripted redirects are blocked', () => {
  expect(go('https://other.com/')).toBe('ask');
  expect(go('https://other.com/', 'click', true, { ...policy, externalNavigation: 'in-app' })).toBe('allow');
  expect(go('https://other.com/', 'click', true, { ...policy, externalNavigation: 'block' })).toBe('block');
  expect(go('https://other.com/', 'other', true, { ...policy, externalNavigation: 'in-app' })).toBe('block');
  expect(go('https://other.com/', 'other', true, { ...policy, blockPopups: false })).toBe('ask');
  expect(go('https://other.com/', 'backforward')).toBe('allow');
});

test('frames may load web content but not app or file links', () => {
  expect(go('https://player.example/embed', 'other', false)).toBe('allow');
  expect(go('blob:https://player.example/1', 'other', false)).toBe('allow');
  expect(go('itms-apps://apple.com/app', 'other', false)).toBe('block');
  expect(go('file:///etc/passwd', 'other', false)).toBe('block');
});

test('only a tap can open another app, and unknown schemes never do', () => {
  expect(go('mailto:a@b.co')).toBe('system');
  expect(go('tel:123', 'other')).toBe('block');
  for (const url of ['itms-apps://x', 'file:///x', 'javascript:alert(1)', 'data:text/html,x', 'not a url']) expect(go(url)).toBe('block');
});

test('popups are blocked unless they stay on the site', () => {
  expect(decidePopup('https://cinejoy.pk/watch', policy)).toEqual({ action: 'allow' });
  expect(decidePopup('https://ads.example/', policy)).toEqual({ action: 'block', notice: 'open' });
  expect(decidePopup('itms-apps://x', policy)).toEqual({ action: 'block', notice: 'none' });
  expect(decidePopup('https://other.com/', { ...policy, blockPopups: false })).toEqual({ action: 'ask' });
});

test('ad hosts never open, whatever the settings allow', () => {
  const open: Policy = { ...policy, blockPopups: false, externalNavigation: 'in-app' };
  const decide = (navigationType: string) => decideNavigation({ url: 'https://popads.net/x', navigationType, isTopFrame: true }, open);
  expect(decide('click')).toEqual({ action: 'block', notice: 'plain' });
  expect(decide('other')).toEqual({ action: 'block', notice: 'none' });
  expect(decidePopup('https://popads.net/x', open)).toEqual({ action: 'block', notice: 'none' });
});

test('hostOf ignores www and non-web URLs', () => {
  expect(hostOf('https://www.cinejoy.pk/a')).toBe('cinejoy.pk');
  expect(hostOf('file:///a')).toBe('');
});

test('navigateScript cannot be broken out of', () => {
  const url = 'https://x.co/?a=");alert(1);//</script>\u2028';
  const script = navigateScript(url);
  expect(script).not.toMatch(/[<\u2028]/);
  const assign = jest.fn();
  new Function('window', script)({ location: { assign } });
  expect(assign).toHaveBeenCalledWith(url);
});
