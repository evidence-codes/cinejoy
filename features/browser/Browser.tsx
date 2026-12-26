import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Share, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import { router } from 'expo-router';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Text } from '@/components/Text';
import { Icon } from '@/components/Icon';
import { adHostMatcher } from '@/features/adblock/rules';
import { DownloadPicker } from '@/features/downloads/DownloadPicker';
import { startDownload } from '@/services/downloads/manager';
import { parseExposedVideoSources, exposedMediaSourcesScript } from '@/features/downloads/sourceDiscovery';
import type { VideoSource } from '@/types/media';
import { useContentFilter } from '@/hooks/useContentFilter';
import { useSettings } from '@/hooks/useSettings';
import { HOME_URL } from '@/services/webview/config';
import { attachFilter } from '@/services/webview/contentFilter';
import { navigateScript } from '@/services/webview/scripts';
import { choose } from '@/utils/choose';
import { colors, space } from '@/utils/theme';
import { BlockedNotice, LoadingLine, SiteStrip, Toolbar, type Shield } from './BrowserChrome';
import { decideNavigation, decidePopup, hostOf, type Decision, type NavigationRequest } from './navigation';

type Page = WebView<object>;
const NOTICE_MS = 6000;

export function Browser({ expanded, onExpand }: { expanded: boolean; onExpand: () => void }) {
  const { adBlockMode, allowlist, blockPopups, externalNavigation, javaScript } = useSettings();
  const web = useRef<Page>(null);
  const trustedHosts = useRef(new Set([hostOf(HOME_URL)]));
  const [page, setPage] = useState({ url: HOME_URL, canGoBack: false, canGoForward: false });
  const [pageTitle, setPageTitle] = useState('CineJoy');
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<{ url: string; canOpen: boolean } | null>(null);
  const [paused, setPaused] = useState(false);
  const [sources, setSources] = useState<VideoSource[]>([]);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [mediaDetected, setMediaDetected] = useState(false);
  const [instance, setInstance] = useState({ key: 0, start: HOME_URL });
  const mode = paused ? 'off' : adBlockMode;
  const filter = useContentFilter(mode, allowlist, () => web.current?.reload());
  const isAdHost = useMemo(() => adHostMatcher(mode, allowlist), [mode, allowlist]);

  useEffect(() => {
    if (!blocked) return;
    const timer = setTimeout(() => setBlocked(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [blocked]);

  const rebuild = (start: string) => {
    setError(null); setLoading(true); setSources([]); setMediaDetected(false);
    setPage({ url: start, canGoBack: false, canGoForward: false });
    setInstance(({ key }) => ({ key: key + 1, start }));
  };
  const appliedJavaScript = useRef(javaScript);
  useEffect(() => {
    if (appliedJavaScript.current === javaScript) return;
    appliedJavaScript.current = javaScript;
    rebuild(page.url);
  }, [javaScript, page.url]);

  const load = useCallback((url: string) => {
    if (javaScript) web.current?.injectJavaScript(navigateScript(url));
    else rebuild(url);
  }, [javaScript]);
  const openHere = useCallback((url: string) => {
    setBlocked(null); trustedHosts.current.add(hostOf(url)); load(url);
  }, [load]);

  const apply = useCallback((decision: Decision, url: string): boolean => {
    switch (decision.action) {
      case 'allow': return true;
      case 'system': Linking.openURL(url).catch(() => undefined); return false;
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
      if (picked === 'pause') setPaused(!paused); else router.push('/allowlist');
    });
  };
  const onPopup = (url: string) => { if (apply(decidePopup(url, policy()), url)) openHere(url); };
  const onPageChange = ({ url, canGoBack, canGoForward }: WebViewNavigation) => {
    if (hostOf(url)) setPage({ url, canGoBack, canGoForward });
  };
  const onWebMessage = (event: { nativeEvent: { data: string } }) => {
    try {
      const data = JSON.parse(event.nativeEvent.data) as { type?: string; sources?: unknown; title?: string };
      if (data.type !== 'CINEJOY_MEDIA_SOURCES') return;
      const detected = parseExposedVideoSources(data.sources, page.url);
      setSources(detected);
      setMediaDetected(detected.length > 0);
      if (data.title?.trim()) setPageTitle(data.title.trim().slice(0, 180));
      setDiscovering(false);
    } catch { /* Ignore malformed or unrelated page messages. */ }
  };
  const discover = () => {
    setSources([]);
    setDiscovering(true);
    setPickerVisible(true);
    web.current?.injectJavaScript(exposedMediaSourcesScript);
    setTimeout(() => setDiscovering(false), 1800);
  };
  const host = hostOf(page.url);

  return (
    <View style={styles.fill}>
      <View style={styles.fill}>
        {filter !== 'loading' && <WebView<object>
          key={instance.key} ref={web} source={{ uri: instance.start }}
          style={styles.web} containerStyle={styles.web}
          originWhitelist={['*']} onShouldStartLoadWithRequest={onNavigation}
          onOpenWindow={({ nativeEvent }) => onPopup(nativeEvent.targetUrl)}
          onMessage={onWebMessage}
          onNavigationStateChange={onPageChange}
          onLoadStart={() => { setError(null); setLoading(true); setSources([]); setMediaDetected(false); }}
          onLoadProgress={({ nativeEvent }) => setProgress(nativeEvent.progress)}
          onLoadEnd={() => { setLoading(false); web.current?.injectJavaScript(exposedMediaSourcesScript); }}
          onError={({ nativeEvent }) => {
            if (hostOf(nativeEvent.url)) setPage((p) => ({ ...p, url: nativeEvent.url }));
            setError(nativeEvent.description);
          }}
          onContentProcessDidTerminate={() => rebuild(page.url)}
          renderError={() => <View />}
          javaScriptEnabled={javaScript}
          allowsInlineMediaPlayback allowsPictureInPictureMediaPlayback allowsAirPlayForMediaPlayback
          allowsBackForwardNavigationGestures pullToRefreshEnabled
          allowFileAccessFromFileURLs={false} allowUniversalAccessFromFileURLs={false}
          mediaCapturePermissionGrantType="deny" webviewDebuggingEnabled={__DEV__}
        />}
        {loading && !error && progress < 0.3 && <View pointerEvents="none" style={styles.cover}><ActivityIndicator color={colors.secondary} /></View>}
        {loading && !error && <LoadingLine progress={progress} />}
        {error && <View style={styles.cover}><EmptyState icon="wifi.exclamationmark" title={`Can't open ${host}`} message={error} /><Button label="Try Again" onPress={() => rebuild(page.url)} /></View>}
        {mediaDetected && !pickerVisible && !expanded && <View style={styles.detectedBanner}>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="film" color="text" size={16} /><Text variant="headline">Video detected</Text></View>
            <Text variant="caption" color="secondary">{sources.length} downloadable source{sources.length === 1 ? '' : 's'} available</Text>
          </View>
          <Button label="Download" onPress={() => {
            if (sources.length === 1) {
              void startDownload(sources[0], pageTitle).then(() => {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                Alert.alert("Download started", "You can follow progress and manage the file in Downloads.");
              }).catch((error) => Alert.alert("Download failed", error instanceof Error ? error.message : "Unable to start this download."));
            } else {
              setPickerVisible(true);
              setDiscovering(false);
            }
          }} />
          <Button label="×" onPress={() => setMediaDetected(false)} />
        </View>}
        {blocked && <BlockedNotice host={hostOf(blocked.url)} onOpen={blocked.canOpen ? () => openHere(blocked.url) : undefined} onDismiss={() => setBlocked(null)} />}
      </View>
      {host !== hostOf(HOME_URL) && <SiteStrip host={host} secure={page.url.startsWith('https:')} />}
      {!expanded && (
        <View>
          <View style={styles.downloadAction}>
            <Button label={sources.length ? `Download · ${sources.length} source${sources.length === 1 ? '' : 's'}` : 'Find downloadable video'} onPress={discover} />
          </View>
          <Toolbar loading={loading && !error} onReload={() => (error ? rebuild(page.url) : web.current?.reload())}
            onStop={() => { web.current?.stopLoading(); setLoading(false); }}
            shield={shield} onShield={onShield} canGoBack={page.canGoBack} canGoForward={page.canGoForward}
            onBack={() => web.current?.goBack()} onForward={() => web.current?.goForward()}
            onHome={() => (error ? rebuild(HOME_URL) : load(HOME_URL))}
            onShare={() => void Share.share({ url: page.url })} onExpand={onExpand}
          />
        </View>
      )}
      <DownloadPicker visible={pickerVisible} title={pageTitle} sources={sources} discovering={discovering} onClose={() => setPickerVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  web: { flex: 1, backgroundColor: colors.background },
  cover: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, paddingBottom: space.xxl },
  downloadAction: { paddingHorizontal: space.md, paddingVertical: space.sm, backgroundColor: colors.surface },
  detectedBanner: { position: 'absolute', left: space.md, right: space.md, bottom: 76, zIndex: 10, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: 16, backgroundColor: colors.elevated, borderWidth: 1, borderColor: colors.accent },
});
