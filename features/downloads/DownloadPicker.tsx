import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import type { VideoSource } from '@/types/media';
import { startDownload } from '@/services/downloads/manager';
import { colors, radius, space } from '@/utils/theme';

export function DownloadPicker({
  visible, title, sources, discovering = false, onClose,
}: { visible: boolean; title: string; sources: VideoSource[]; discovering?: boolean; onClose: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const download = async (source: VideoSource) => {
    setBusy(source.id);
    setMessage(null);
    try {
      await startDownload(source, title);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setMessage('Download started. Track progress in Downloads.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to start this download.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.scrim}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close download options" />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.heading}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text variant="title">Download video</Text>
              <Text variant="callout" color="secondary" numberOfLines={2}>{title}</Text>
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
              <Icon name="xmark.circle.fill" color="secondary" size={26} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: space.sm }}>
            {discovering && sources.length === 0 ? (
              <View style={styles.notice}>
                <ActivityIndicator color={colors.accent} />
                <Text color="secondary">Looking for video sources exposed by this page…</Text>
              </View>
            ) : sources.length === 0 ? (
              <View style={styles.notice}>
                <Icon name="info.circle" color="secondary" size={22} />
                <Text color="secondary">No supported downloadable source was exposed. Some embedded players do not expose media URLs to the page.</Text>
              </View>
            ) : sources.map((source) => (
              <View key={source.id} style={styles.source}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text variant="headline">{source.quality || source.label}</Text>
                  <Text variant="caption" color="secondary">{source.kind === 'file' ? 'Direct video file' : 'HLS offline asset'}{source.mimeType ? ` · ${source.mimeType}` : ''}</Text>
                </View>
                <Pressable onPress={() => void download(source)} disabled={busy !== null} accessibilityRole="button" style={styles.downloadButton}>
                  {busy === source.id ? <ActivityIndicator color="#fff" /> : <Icon name="arrow.down" color="text" />}
                  <Text variant="callout">{source.kind === 'hls' ? 'Save offline' : 'Download'}</Text>
                </Pressable>
              </View>
            ))}
          </ScrollView>
          {message && <Text variant="callout" color={message.startsWith('Download started') ? 'success' : 'secondary'}>{message}</Text>}
          <Button label="Done" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.64)' },
  sheet: { maxHeight: '78%', gap: space.lg, padding: space.xl, paddingBottom: space.xxl, backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  handle: { alignSelf: 'center', width: 38, height: 5, borderRadius: 9, backgroundColor: colors.border },
  heading: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  source: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: colors.elevated },
  downloadButton: { minWidth: 100, minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: radius.md, backgroundColor: colors.accent, paddingHorizontal: space.sm },
  notice: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.elevated },
});
