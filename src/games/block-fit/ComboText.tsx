import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOutUp, ZoomIn } from 'react-native-reanimated';

import { Txt } from '@/ui/Txt';
import { colors } from '@/ui/theme';
import type { GameState } from './game';
import type { Layout } from './layout';

const SHOW_MS = 800;

/** Points for the last cleared line, and the combo, shown over the board for a moment. */
export function ComboText({ layout, state }: { layout: Layout; state: GameState }) {
  const [last, setLast] = useState(state);
  const [points, setPoints] = useState(0);
  // The new score minus the old one. Set while drawing, so the text comes with the move itself.
  if (last !== state) {
    setLast(state);
    setPoints(state.combo > 0 ? state.score - last.score : 0);
  }
  useEffect(() => {
    if (points === 0) return;
    const timer = setTimeout(() => setPoints(0), SHOW_MS);
    return () => clearTimeout(timer);
  }, [points, state]);
  if (points === 0) return null;
  return (
    <Animated.View
      key={state.movesUsed}
      entering={ZoomIn.duration(160)}
      exiting={FadeOutUp.duration(200)}
      style={[
        styles.box,
        {
          top: layout.boardY + layout.boardSize * 0.36,
          left: layout.boardX,
          width: layout.boardSize,
        },
      ]}
    >
      <View style={styles.pill}>
        {state.combo > 1 && (
          <Txt size={30} weight="semibold" color={colors.gold}>
            {`Combo x${state.combo}`}
          </Txt>
        )}
        <Txt size={40} weight="semibold">
          {`+${points}`}
        </Txt>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', alignItems: 'center', pointerEvents: 'none' },
  pill: {
    alignItems: 'center',
    paddingHorizontal: 26,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: 'rgba(23,12,61,0.88)',
  },
});
