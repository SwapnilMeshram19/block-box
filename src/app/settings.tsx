import Constants from 'expo-constants';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { RoundButton } from '@/ui/Button';
import { Ice, Icon, Lock, Star } from '@/ui/Icon';
import { Header, Screen } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';
import { VibrationSwitch } from '@/ui/VibrationSwitch';
import { colors, radius } from '@/ui/theme';

const RULES: readonly { icon: ReactNode; text: string }[] = [
  {
    icon: <Icon name="grid" size={28} />,
    text: 'Drag pieces to the board. A full row or column clears.',
  },
  { icon: <Star size={28} />, text: 'Clear the line of a star to collect it.' },
  {
    icon: <Ice size={28} />,
    text: 'Clear a line once to break its ice, and again to clear the block.',
  },
  { icon: <Lock size={28} />, text: 'Locked blocks never clear, but they help to fill a line.' },
  {
    icon: <Icon name="endless" size={28} />,
    text: 'Endless has no move limit. It ends when no piece fits.',
  },
  {
    icon: <Icon name="best" size={28} />,
    text: 'Clear lines in moves one after another for a combo and more points.',
  },
];

export default function Settings() {
  return (
    <Screen>
      <Header
        title="Settings"
        left={<RoundButton icon="back" label="Back" onPress={() => router.dismissTo('/')} />}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.panel}>
          <VibrationSwitch />
        </View>
        <Txt size={18} weight="semibold" style={styles.title}>
          How to play Block fit
        </Txt>
        <View style={[styles.panel, styles.rules]}>
          {RULES.map((rule) => (
            <View key={rule.text} style={styles.rule}>
              {rule.icon}
              <Txt size={16} weight="regular" style={styles.ruleText}>
                {rule.text}
              </Txt>
            </View>
          ))}
        </View>
        <Txt size={14} color={colors.textSoft} style={styles.version}>
          {`Block box ${Constants.expoConfig?.version ?? ''}`}
        </Txt>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', padding: 16 },
  panel: { borderRadius: radius, backgroundColor: colors.panel, paddingHorizontal: 18 },
  title: { marginTop: 28, marginBottom: 12 },
  rules: { paddingVertical: 18, gap: 18 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  ruleText: { flex: 1, lineHeight: 22 },
  version: { textAlign: 'center', marginTop: 28 },
});
