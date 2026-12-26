import { Tabs } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Icon, type IconName } from '@/components/Icon';
import { isActive } from '@/features/downloads/list';
import { tabBarStyle } from '@/features/browser/tabBar';
import { useDownloads } from '@/hooks/useDownloads';
import { colors } from '@/utils/theme';

const icon = (name: IconName) => ({ focused }: { focused: boolean }) =>
  <Icon name={name} size={24} color={focused ? 'accent' : 'secondary'} />;

export default function TabsLayout() {
  const active = useDownloads().filter(isActive).length;
  return (
    <Tabs
      screenListeners={{ tabPress: () => void Haptics.selectionAsync() }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.secondary,
        tabBarStyle,
        tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.text },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Browse', tabBarIcon: icon('safari') }} />
      <Tabs.Screen name="downloads" options={{ title: 'Downloads', tabBarIcon: icon('arrow.down.to.line'), tabBarBadge: active || undefined }} />
      <Tabs.Screen name="library" options={{ title: 'Library', tabBarIcon: icon('play.rectangle.on.rectangle') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: icon('gearshape') }} />
    </Tabs>
  );
}
