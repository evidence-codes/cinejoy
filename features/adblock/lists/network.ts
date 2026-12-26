import data from './hosts.json';

/** Networks that open popups or take over the page. Blocked in every mode. */
export const popupHosts = [
  'a-ads.com', 'adcash.com', 'adsterra.com', 'clickadu.com', 'effectivecpmgate.com', 'effectivegatecpm.com',
  'exoclick.com', 'exosrv.com', 'highperformanceformat.com', 'hilltopads.net', 'juicyads.com', 'monetag.com',
  'onclckds.com', 'onclickads.net', 'onclkds.com', 'popads.net', 'popcash.net', 'popmyads.com',
  'profitablecpmrate.com', 'propellerads.com', 'trafficjunky.net', 'trafficstars.com', 'tsyndicate.com',
];

/** Trackers missing from the main list. */
export const trackerHosts = [
  // Serves the analytics script on cinejoy.pk.
  'a.wing.st',
  'amplitude.com', 'clarity.ms', 'cloudflareinsights.com', 'google-analytics.com', 'googletagmanager.com',
  'hotjar.com', 'mc.yandex.ru', 'mixpanel.com', 'plausible.io', 'segment.io',
];

/** Ad and tracker hosts maintained by Peter Lowe. */
export const listedHosts: readonly string[] = data.hosts;
export const listVersion: string = data.version;

/** WebKit patterns for ad paths on other sites. They can match too much, so only Strict uses them. */
export const strictPatterns = ['/ads/', '/adserver', '/pagead/', 'popunder', '/prebid[^/]*\\.js'];
