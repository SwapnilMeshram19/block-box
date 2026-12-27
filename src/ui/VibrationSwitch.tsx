import { Pressable, StyleSheet, View } from 'react-native';

import { setVibration, useProgress } from '@/progress';
import { Icon } from './Icon';
import { Txt } from './Txt';
import { colors } from './theme';

/** Used in Settings and while a game is paused. */
export function VibrationSwitch() {
  const { vibration } = useProgress();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: vibration }}
      accessibilityLabel="Vibration"
      onPress={() => setVibration(!vibration)}
      style={styles.setting}
    >
      <Icon name="vibrate" />
      <Txt size={20} style={styles.settingName}>
        Vibration
      </Txt>
      <View
        style={[styles.switch, { backgroundColor: vibration ? colors.switchOn : colors.starOff }]}
      >
        <View style={[styles.knob, { alignSelf: vibration ? 'flex-end' : 'flex-start' }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  setting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginVertical: 16,
    minHeight: 52,
  },
  settingName: { flex: 1 },
  switch: { width: 64, height: 36, borderRadius: 18, padding: 3 },
  knob: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.text },
});
