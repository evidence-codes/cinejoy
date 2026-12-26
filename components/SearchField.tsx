import { TextInput, View } from 'react-native';
import { colors, radius, space } from '@/utils/theme';
import { Icon } from './Icon';

// Uncontrolled: writing the value back from React drops letters during fast typing.
export function SearchField({ onChange, placeholder }: { onChange: (v: string) => void; placeholder: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: colors.elevated }}>
      <Icon name="magnifyingglass" size={17} color="secondary" />
      <TextInput
        autoFocus
        onChangeText={onChange}
        placeholder={placeholder}
        accessibilityLabel={placeholder}
        placeholderTextColor={colors.secondary}
        clearButtonMode="while-editing"
        autoCorrect={false}
        returnKeyType="search"
        style={{ flex: 1, minHeight: 44, color: colors.text, fontSize: 16 }}
      />
    </View>
  );
}
