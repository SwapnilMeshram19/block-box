import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import type { Scene } from '@/ui/scenes';
import { colors, radius } from '@/ui/theme';
import { SIZE, type Board } from './game';
import type { Layout } from './layout';
import type { Cell } from './pieces';
import { SceneCell } from './SceneCell';

export interface ClearedCell extends Cell {
  star: boolean;
}

export interface ClearEffect {
  id: number;
  cells: ClearedCell[];
}

interface Props {
  layout: Layout;
  board: Board;
  scene: Scene;
  /** Where the dragged piece would land. */
  ghost: Cell[];
  /** Cells that would clear if it were dropped there. */
  lit: Cell[];
  clearing: ClearEffect | null;
}

const ROWS = Array.from({ length: SIZE }, (_, i) => i);

export const BoardView = memo(function BoardView({
  layout,
  board,
  scene,
  ghost,
  lit,
  clearing,
}: Props) {
  const { pitch, cell, boardSize, inset } = layout;
  const at = (n: number) => inset + n * pitch;
  const place = (c: Cell) => ({
    left: at(c.col),
    top: at(c.row),
    width: cell,
    height: cell,
    borderRadius: cell * 0.18,
  });

  return (
    <View
      accessibilityLabel="8 by 8 board"
      style={[styles.board, { width: boardSize, height: boardSize }]}
    >
      {ROWS.map((row) =>
        ROWS.map((col) => {
          const state = board[row * SIZE + col];
          return state === 'empty' ? (
            <View key={`${row}-${col}`} style={[styles.empty, place({ row, col })]} />
          ) : (
            <SceneCell
              key={`${row}-${col}`}
              scene={scene}
              x={at(col)}
              y={at(row)}
              size={cell}
              boardSize={boardSize}
              star={state === 'star'}
            />
          );
        }),
      )}
      {lit.map((c) => (
        <View key={`l${c.row}-${c.col}`} style={[styles.lit, place(c)]} />
      ))}
      {ghost.map((c) => (
        <View key={`g${c.row}-${c.col}`} style={[styles.ghost, place(c)]} />
      ))}
      {clearing?.cells.map((c, i) => (
        <ClearingCell key={`${clearing.id}-${c.row}-${c.col}`} delay={i * 12}>
          <SceneCell
            scene={scene}
            x={at(c.col)}
            y={at(c.row)}
            size={cell}
            boardSize={boardSize}
            star={c.star}
          />
        </ClearingCell>
      ))}
    </View>
  );
});

/** Fades a cleared cell away while it drifts up a little. */
function ClearingCell({ delay, children }: { delay: number; children: React.ReactNode }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withDelay(delay, withTiming(1, { duration: 320 })));
  }, [delay, progress]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.get(),
    transform: [{ translateY: -10 * progress.get() }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  board: { borderRadius: radius, backgroundColor: colors.board, overflow: 'hidden' },
  empty: { position: 'absolute', backgroundColor: colors.cell },
  ghost: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.4)' },
  lit: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
});
