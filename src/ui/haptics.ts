import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { getProgress } from '@/progress';

function run(effect: () => Promise<void>) {
  if (Platform.OS === 'web' || !getProgress().vibration) return;
  effect().catch(() => {});
}

export const haptics = {
  pick: () => run(() => Haptics.selectionAsync()),
  drop: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  clear: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  win: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
