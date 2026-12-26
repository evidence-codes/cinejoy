import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { Text } from '@/components/Text';
import { toHost } from '@/features/adblock/hosts';
import { updateSettings, useSettings } from '@/hooks/useSettings';
import { colors, radius, space } from '@/utils/theme';

export default function AllowlistScreen() {
  const { allowlist } = useSettings();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    const host = toHost(text);
    if (!host) {
      setError('Enter a site such as example.com');
      return;
    }
    void Haptics.selectionAsync();
    if (!allowlist.includes(host)) updateSettings({ allowlist: [...allowlist, host].sort() });
    setText('');
    setError(null);
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: space.lg, gap: space.lg }}
    >
      <Stack.Screen options={{ headerShown: true, title: 'Allowed Sites', headerBackTitle: 'Settings', headerTintColor: colors.text, headerStyle: { backgroundColor: colors.background } }} />
      <Text variant="callout" color="secondary">
        Nothing is filtered on these sites, and anything they provide to other pages is allowed. Add a site here if blocking breaks it.
      </Text>
      <View style={{ gap: space.sm }}>
        <TextInput
          key={allowlist.length}
          defaultValue={text}
          onChangeText={setText}
          onSubmitEditing={add}
          placeholder="example.com"
          accessibilityLabel="Site to allow"
          placeholderTextColor={colors.secondary}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="done"
          style={{ minHeight: 48, paddingHorizontal: space.lg, borderRadius: radius.md, backgroundColor: colors.elevated, color: colors.text, fontSize: 16 }}
        />
        {error && <Text variant="caption" color="accent" accessibilityLiveRegion="polite">{error}</Text>}
        <Button label="Allow Site" onPress={add} />
      </View>
      {allowlist.length > 0 && (
        <Card>
          {allowlist.map((host) => (
            <View key={host} style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: space.lg, minHeight: 50 }}>
              <Text style={{ flex: 1 }}>{host}</Text>
              <IconButton icon="trash" label={`Remove ${host}`} onPress={() => updateSettings({ allowlist: allowlist.filter((h) => h !== host) })} />
            </View>
          ))}
        </Card>
      )}
    </ScrollView>
  );
}
