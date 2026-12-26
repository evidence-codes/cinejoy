import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Text } from '@/components/Text';
import { colors, radius, space } from '@/utils/theme';

export type Shield = 'on' | 'off' | 'paused' | 'failed';

const shieldLabels: Record<Shield, string> = {
  on: 'Ad blocking on',
  off: 'Ad blocking off',
  paused: 'Ad blocking paused',
  failed: 'Ad blocking unavailable',
};

/** Shown only away from the home site, so it is always clear whose page this is. */
export function SiteStrip({ host, secure }: { host: string; secure: boolean }) {
  return (
    <View accessible accessibilityLabel={`Current site, ${host}${secure ? '' : ', not secure'}`} style={styles.site}>
      <Icon name={secure ? 'lock.fill' : 'exclamationmark.triangle.fill'} size={11} color="secondary" />
      <Text variant="caption" color="secondary" numberOfLines={1} ellipsizeMode="head" style={{ flexShrink: 1 }}>{host}</Text>
    </View>
  );
}

export function LoadingLine({ progress }: { progress: number }) {
  return <View pointerEvents="none" style={[styles.progress, { width: `${Math.max(5, progress * 100)}%` }]} />;
}

interface ToolbarProps {
  canGoBack: boolean;
  canGoForward: boolean;
  onBack: () => void;
  onForward: () => void;
  onHome: () => void;
  loading: boolean;
  onReload: () => void;
  onStop: () => void;
  shield: Shield;
  onShield: () => void;
  onShare: () => void;
  onExpand: () => void;
}

export function Toolbar(props: ToolbarProps) {
  return (
    <View style={styles.toolbar}>
      <IconButton icon="chevron.left" label="Back" disabled={!props.canGoBack} onPress={props.onBack} />
      <IconButton icon="chevron.right" label="Forward" disabled={!props.canGoForward} onPress={props.onForward} />
      <IconButton icon="house" label="Home" onPress={props.onHome} />
      <IconButton icon={props.loading ? 'xmark' : 'arrow.clockwise'} label={props.loading ? 'Stop' : 'Reload'} onPress={props.loading ? props.onStop : props.onReload} />
      <IconButton icon={props.shield === 'on' ? 'shield.lefthalf.filled' : 'shield.slash'} label={shieldLabels[props.shield]} onPress={props.onShield} />
      <IconButton icon="square.and.arrow.up" label="Share" onPress={props.onShare} />
      <IconButton icon="arrow.up.left.and.arrow.down.right" label="Hide controls" onPress={props.onExpand} />
    </View>
  );
}

export function BlockedNotice({ host, onOpen, onDismiss }: { host: string; onOpen?: () => void; onDismiss: () => void }) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.notice}>
      <Icon name="hand.raised.fill" size={18} color="accent" />
      <Text variant="callout" numberOfLines={2} style={{ flex: 1 }}>Blocked {host}</Text>
      {onOpen && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Open ${host}`} onPress={onOpen} style={styles.noticeAction}>
          <Text variant="callout" style={{ fontWeight: '600' }}>Open</Text>
        </Pressable>
      )}
      <IconButton icon="xmark" label="Dismiss" onPress={onDismiss} />
    </View>
  );
}

const styles = StyleSheet.create({
  site: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: space.xs, paddingHorizontal: space.lg, backgroundColor: colors.surface },
  progress: { position: 'absolute', left: 0, top: 0, height: 2, backgroundColor: colors.accent },
  toolbar: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: colors.surface },
  notice: { position: 'absolute', left: space.md, right: space.md, bottom: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: space.lg, borderRadius: radius.md, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, backgroundColor: colors.elevated },
  noticeAction: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm },
});
