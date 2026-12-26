import { router } from 'expo-router';
import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';
import { Screen } from '@/components/Screen';
import { listedHosts, listVersion } from '@/features/adblock/lists/network';
import { Section, ToggleRow, ValueRow } from '@/features/settings/Section';
import { adBlockModes, externalNavigation, sleepTimers, speeds, subtitleModes, type Settings } from '@/features/settings/schema';
import { setSampleData, useSampleData } from '@/hooks/useDownloads';
import { updateSettings, useSettings } from '@/hooks/useSettings';
import { useStorageSpace } from '@/hooks/useStorageSpace';
import { choose } from '@/utils/choose';
import { formatBytes } from '@/utils/format';

const adBlockLabels = { strict: 'Strict', balanced: 'Balanced', permissive: 'Permissive', off: 'Off' };
const externalLabels = { ask: 'Ask', 'in-app': 'Open in app', block: 'Block' };
const subtitleLabels = { off: 'Off', system: 'iPhone language' };
const speedLabel = (v: number) => `${v}×`;
const sleepLabel = (v: number) => (v === 0 ? 'Off' : `${v} min`);

function set(patch: Partial<Settings>) {
  void Haptics.selectionAsync();
  updateSettings(patch);
}

export default function SettingsScreen() {
  const s = useSettings();
  const samples = useSampleData();
  const { free } = useStorageSpace();
  const config = Constants.expoConfig;

  return (
    <Screen title="Settings">
      <Section title="Browsing" note="Balanced suits most sites. If a page breaks, try Permissive or add it to Allowed Sites. Changes here reload the current page.">
        <ValueRow icon="shield.lefthalf.filled" label="Ad Blocking" value={adBlockLabels[s.adBlockMode]}
          onPress={() => choose('Ad Blocking', adBlockModes.map((value) => ({ value, label: adBlockLabels[value] })), (adBlockMode) => set({ adBlockMode }))} />
        <ValueRow icon="checkmark.shield" label="Allowed Sites" value={s.allowlist.length ? String(s.allowlist.length) : 'None'} onPress={() => router.push('/allowlist')} />
        <ToggleRow icon="macwindow.badge.plus" label="Block Popups and Redirects" value={s.blockPopups} onChange={(blockPopups) => set({ blockPopups })} />
        <ToggleRow icon="curlybraces" label="JavaScript" value={s.javaScript} onChange={(javaScript) => set({ javaScript })} />
        <ValueRow icon="arrow.up.forward.square" label="External Links" value={externalLabels[s.externalNavigation]}
          onPress={() => choose('External Links', externalNavigation.map((value) => ({ value, label: externalLabels[value] })), (v) => set({ externalNavigation: v }))} />
      </Section>

      <Section title="Downloads" note="Wi-Fi Only takes effect once downloads are added.">
        <ToggleRow icon="wifi" label="Wi-Fi Only" value={s.wifiOnly} onChange={(wifiOnly) => set({ wifiOnly })} />
        <ValueRow icon="folder" label="Location" value="Private to this app" />
        <ValueRow icon="internaldrive" label="Storage" value={`${formatBytes(free)} free`} />
      </Section>

      <Section title="Playback" note="Saved now. These take effect once the player is added.">
        <ValueRow icon="speedometer" label="Default Speed" value={speedLabel(s.defaultSpeed)}
          onPress={() => choose('Default Speed', speeds.map((value) => ({ value, label: speedLabel(value) })), (defaultSpeed) => set({ defaultSpeed }))} />
        <ToggleRow icon="play.circle" label="Auto-Resume" value={s.autoResume} onChange={(autoResume) => set({ autoResume })} />
        <ValueRow icon="captions.bubble" label="Subtitles" value={subtitleLabels[s.subtitles]}
          onPress={() => choose('Subtitles', subtitleModes.map((value) => ({ value, label: subtitleLabels[value] })), (subtitles) => set({ subtitles }))} />
        <ValueRow icon="moon.zzz" label="Sleep Timer" value={sleepLabel(s.sleepTimerMinutes)}
          onPress={() => choose('Sleep Timer', sleepTimers.map((value) => ({ value, label: sleepLabel(value) })), (sleepTimerMinutes) => set({ sleepTimerMinutes }))} />
      </Section>

      <Section title="About" note="Settings stay on this iPhone. The app has no analytics and no account.">
        <ValueRow icon="info.circle" label="Version" value={config?.version ?? 'Unknown'} />
        <ValueRow icon="list.bullet.rectangle" label="Blocklist" value={`${listVersion}, ${listedHosts.length.toLocaleString()} hosts`} />
        <ValueRow icon="hammer" label="Build" value={config?.ios?.buildNumber ?? 'Unknown'} />
      </Section>

      {__DEV__ && (
        <Section title="Developer" note="Development builds only. Resets when the app restarts.">
          <ToggleRow icon="film.stack" label="Show Sample Data" value={samples} onChange={setSampleData} />
        </Section>
      )}
    </Screen>
  );
}
