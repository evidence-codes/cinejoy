import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Share, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import { router } from 'expo-router';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { adHostMatcher } from '@/features/adblock/rules';
import { useContentFilter } from '@/hooks/useContentFilter';
import { useSettings } from '@/hooks/useSettings';
import { HOME_URL } from '@/services/webview/config';
import { attachFilter } from '@/services/webview/contentFilter';
import { navigateScript } from '@/services/webview/scripts';
import { choose } from '@/utils/choose';
import { colors, space } from '@/utils/theme';
import { BlockedNotice, LoadingLine, SiteStrip, Toolbar, type Shield } from './BrowserChrome';
import { decideNavigation, decidePopup, hostOf, type Decision, type NavigationRequest } from './navigation';

// The package's default type parameter makes its props `never`, so name one.
type Page = WebView<object>;

const NOTICE_MS = 6000;

export function Browser({ expanded, onExpand }: { expanded: boolean; onExpand: () => void }) {
  const { adBlockMode, allowlist, blockPopups, externalNavigation, javaScript } = useSettings();
  const web = useRef<Page>(null);
  const trustedHosts = useRef(new Set([hostOf(HOME_URL)]));

  const [page, setPage] = useState({ url: HOME_URL, canGoBack: false, canGoForward: false });
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<{ url: string; canOpen: boolean } | null>(null);
  // Resets when the app restarts, so filtering is never left off by accident.
  const [paused, setPaused] = useState(false);
  const mode = paused ? 'off' : adBlockMode;
  const filter = useContentFilter(mode, allowlist, () => web.current?.reload());
  const isAdHost = useMemo(() => adHostMatcher(mode, allowlist), [mode, allowlist]);
  // A new key rebuilds the WebView; `start` is the page it opens on.
  const [instance, setInstance] = useState({ key: 0, start: HOME_URL });

  useEffect(() => {
    if (!blocked) return;
    const timer = setTimeout(() => setBlocked(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [blocked]);

  const rebuild = (start: string) => {
    setError(null);
    setLoading(true);
    setPage({ url: start, canGoBack: false, canGoForward: false });
    setInstance(({ key }) => ({ key: key + 1, start }));
  };

  // WebKit applies the JavaScript setting to new pages only, so reopen this one.
  const appliedJavaScript = useRef(javaScript);
  useEffect(() => {
    if (appliedJavaScript.current === javaScript) return;
    appliedJavaScript.current = javaScript;
    rebuild(page.url);
  }, [javaScript, page.url]);

  const load = useCallback((url: string) => {
    // The script keeps back history, but cannot run while JavaScript is off.
    if (javaScript) web.current?.injectJavaScript(navigateScript(url));
    else rebuild(url);
  }, [javaScript]);

  const openHere = useCallback((url: string) => {
    setBlocked(null);
    trustedHosts.current.add(hostOf(url));
    load(url);
  }, [load]);

  /** Acts on a decision and reports whether the current page may continue to it. */
  const apply = useCallback((decision: Decision, url: string): boolean => {
    switch (decision.action) {
      case 'allow':
        return true;
      case 'system':
        Linking.openURL(url).catch(() => undefined);
        return false;
      case 'ask':
        choose(`Leave for ${hostOf(url)}?`, [{ label: 'Open Here', value: 'here' }, { label: 'Open in Safari', value: 'safari' }], (where) => {
          if (where === 'here') openHere(url);
          else Linking.openURL(url).catch(() => undefined);
        });
        return false;
      case 'block':
        if (decision.notice !== 'none') {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          setBlocked({ url, canOpen: decision.notice === 'open' });
        }
        return false;
    }
  }, [openHere]);

  const policy = () => ({ blockPopups, externalNavigation, trustedHosts: trustedHosts.current, isAdHost });

  const onNavigation = (request: NavigationRequest) => {
    if (request.isTopFrame) attachFilter();
    return apply(decideNavigation(request, policy()), request.url);
  };

  const shield: Shield = paused ? 'paused' : adBlockMode === 'off' ? 'off' : filter === 'failed' ? 'failed' : 'on';

  const onShield = () => {
    const pause = { label: paused ? 'Resume Ad Blocking' : 'Pause Ad Blocking', value: 'pause' };
    const allowed = { label: 'Allowed Sites', value: 'allowed' };
    choose('Ad Blocking', adBlockMode === 'off' ? [allowed] : [pause, allowed], (picked) => {
      if (picked === 'pause') setPaused(!paused);
      else router.push('/allowlist');
    });
  };

  const onPopup = (url: string) => {
    if (apply(decidePopup(url, policy()), url)) openHere(url);
  };

  const onPageChange = ({ url, canGoBack, canGoForward }: WebViewNavigation) => {
    if (hostOf(url)) setPage({ url, canGoBack, canGoForward });
  };

  const host = hostOf(page.url);

  return (
    <View style={styles.fill}>
      <View style={styles.fill}>
        {/* Waits for the rules, so the first page is filtered too. */}
        {filter !== 'loading' && <WebView<object>
          key={instance.key}
          ref={web}
          source={{ uri: instance.start }}
          style={styles.web}
          containerStyle={styles.web}
          // Rejected origins would be passed to Safari, so accept all here and decide in the handler below.
          originWhitelist={['*']}
          onShouldStartLoadWithRequest={onNavigation}
          onOpenWindow={({ nativeEvent }) => onPopup(nativeEvent.targetUrl)}
          onNavigationStateChange={onPageChange}
          onLoadStart={() => {
            setError(null);
            setLoading(true);
          }}
          onLoadProgress={({ nativeEvent }) => setProgress(nativeEvent.progress)}
          onLoadEnd={() => setLoading(false)}
          onError={({ nativeEvent }) => {
            if (hostOf(nativeEvent.url)) setPage((p) => ({ ...p, url: nativeEvent.url }));
            setError(nativeEvent.description);
          }}
          onContentProcessDidTerminate={() => rebuild(page.url)}
          renderError={() => <View />}
          javaScriptEnabled={javaScript}
          allowsInlineMediaPlayback
          allowsPictureInPictureMediaPlayback
          allowsAirPlayForMediaPlayback
          allowsBackForwardNavigationGestures
          pullToRefreshEnabled
          allowFileAccessFromFileURLs={false}
          allowUniversalAccessFromFileURLs={false}
          mediaCapturePermissionGrantType="deny"
          webviewDebuggingEnabled={__DEV__}
        />}
        {loading && !error && progress < 0.3 && (
          <View pointerEvents="none" style={styles.cover}>
            <ActivityIndicator color={colors.secondary} />
          </View>
        )}
        {loading && !error && <LoadingLine progress={progress} />}
        {error && (
          <View style={styles.cover}>
            <EmptyState icon="wifi.exclamationmark" title={`Can't open ${host}`} message={error} />
            <Button label="Try Again" onPress={() => rebuild(page.url)} />
          </View>
        )}
        {blocked && (
          <BlockedNotice
            host={hostOf(blocked.url)}
            onOpen={blocked.canOpen ? () => openHere(blocked.url) : undefined}
            onDismiss={() => setBlocked(null)}
          />
        )}
      </View>
      {host !== hostOf(HOME_URL) && <SiteStrip host={host} secure={page.url.startsWith('https:')} />}
      {!expanded && (
        <Toolbar
          loading={loading && !error}
          onReload={() => (error ? rebuild(page.url) : web.current?.reload())}
          onStop={() => {
            web.current?.stopLoading();
            setLoading(false);
          }}
          shield={shield}
          onShield={onShield}
          canGoBack={page.canGoBack}
          canGoForward={page.canGoForward}
          onBack={() => web.current?.goBack()}
          onForward={() => web.current?.goForward()}
          onHome={() => (error ? rebuild(HOME_URL) : load(HOME_URL))}
          onShare={() => void Share.share({ url: page.url })}
          onExpand={onExpand}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  web: { flex: 1, backgroundColor: colors.background },
  cover: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, paddingBottom: space.xxl },
});
