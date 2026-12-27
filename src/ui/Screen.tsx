import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Txt } from './Txt';
import { colors } from './theme';

/** Dark blue page with safe edges. */
export function Screen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient
      colors={[colors.backgroundTop, colors.backgroundBottom]}
      style={[styles.fill, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
    >
      {children}
    </LinearGradient>
  );
}

interface HeaderProps {
  title: string;
  subtitle?: string;
  /** Shows the score in large numbers instead, with the title above it. */
  score?: number;
  left?: ReactNode;
  right?: ReactNode;
}

export function Header({ title, subtitle, score, left, right }: HeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.side}>{left}</View>
      <View style={styles.middle}>
        <Txt
          size={score === undefined ? 22 : 15}
          weight="semibold"
          color={score === undefined ? colors.text : colors.textSoft}
          accessibilityRole="header"
        >
          {title}
        </Txt>
        {score !== undefined && (
          <Txt
            size={32}
            weight="semibold"
            style={styles.score}
            accessibilityLabel={`Score ${score}`}
          >
            {score.toLocaleString('en')}
          </Txt>
        )}
        {subtitle && <Txt size={14}>{subtitle}</Txt>}
      </View>
      <View style={styles.side}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  side: { width: 48, height: 48 },
  score: { lineHeight: 36, fontVariant: ['tabular-nums'] },
  middle: { flex: 1, alignItems: 'center' },
});
