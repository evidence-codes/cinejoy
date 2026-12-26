/** Containers used only by ad products. */
export const adSelectors = [
  'ins.adsbygoogle', '[data-ad-slot]', '[data-ad-client]', '[id^="google_ads_"]', '[id^="div-gpt-ad"]',
  'iframe[src*="doubleclick.net"]', 'iframe[src*="googlesyndication.com"]', 'iframe[src*="exosrv.com"]',
  'iframe[src*="adsterra"]', '[id^="taboola-"]', '.OUTBRAIN',
];

/** Common names that a site might also use for its own content. Strict only. */
export const strictSelectors = [
  '.ad-banner', '.ad-container', '.ad-wrapper', '.ad-slot', '.ads-container', '.advertisement', '.banner-ad',
  '.sponsored-content', '#ad-overlay', '#ad-container', '[class*="popunder"]', 'iframe[src*="/ads/"]',
];
