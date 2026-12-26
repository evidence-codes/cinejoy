import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, space } from '@/utils/theme';
import { Text } from './Text';

/** A scrolling tab root with a large title and optional header actions. */
export function Screen({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  const { top, left, right } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, paddingTop: top, paddingLeft: left, paddingRight: right, backgroundColor: colors.background }}>
      <ScrollView
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.xxl, gap: space.lg }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingTop: space.sm }}>
          <Text variant="largeTitle" accessibilityRole="header" style={{ flex: 1 }}>{title}</Text>
          {actions}
        </View>
        {children}
      </ScrollView>
    </View>
  );
}
