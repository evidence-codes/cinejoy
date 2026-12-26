import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/IconButton';
import { Browser } from '@/features/browser/Browser';
import { tabBarStyle } from '@/features/browser/tabBar';
import { colors, radius, space } from '@/utils/theme';

export default function BrowseScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    navigation.setOptions({ tabBarStyle: expanded ? { display: 'none' } : tabBarStyle });
  }, [expanded, navigation]);

  return (
    <View style={{ flex: 1, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right, backgroundColor: colors.background }}>
      <Browser expanded={expanded} onExpand={() => setExpanded(true)} />
      {expanded && (
        <View style={{ position: 'absolute', right: insets.right + space.md, bottom: insets.bottom + space.md, borderRadius: radius.pill, backgroundColor: colors.elevated }}>
          <IconButton icon="arrow.down.right.and.arrow.up.left" label="Show controls" onPress={() => setExpanded(false)} />
        </View>
      )}
    </View>
  );
}
