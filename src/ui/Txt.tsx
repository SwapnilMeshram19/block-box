import { StyleSheet, Text, type TextProps } from 'react-native';

import { colors, fonts } from './theme';

interface Props extends TextProps {
  size?: number;
  weight?: keyof typeof fonts;
  color?: string;
}

/** All text in the app. Large system text still works, with a limit so game screens keep their layout. */
export function Txt({ size = 16, weight = 'medium', color = colors.text, style, ...rest }: Props) {
  return (
    <Text
      maxFontSizeMultiplier={1.25}
      {...rest}
      style={[styles.base, { fontSize: size, color, fontFamily: fonts[weight] }, style]}
    />
  );
}

const styles = StyleSheet.create({ base: { includeFontPadding: false } });
