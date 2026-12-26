import { Text as RNText, type TextProps } from 'react-native';
import { colors, type as typography, type ColorName, type TypeName } from '@/utils/theme';

interface Props extends TextProps {
  variant?: TypeName;
  color?: ColorName;
}

export function Text({ variant = 'body', color = 'text', style, ...rest }: Props) {
  return <RNText maxFontSizeMultiplier={1.6} {...rest} style={[typography[variant], { color: colors[color] }, style]} />;
}
