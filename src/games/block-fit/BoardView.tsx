import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import type { Scene } from '@/ui/scenes';
import { colors, radius } from '@/ui/theme';
import type { DragState } from './drag';
import { SIZE, type Board } from './game';
import type { Layout } from './layout';
import type { Cell } from './pieces';
import { SceneWindow } from './SceneWindow';
import { cellsPath } from './shapes';

export interface ClearEffect {
  id: number;
  cells: Cell[];
  stars: Cell[];
}

interface Props {
  layout: Layout;
  board: Board;
  scene: Scene;
  drag: DragState;
  clearing: ClearEffect | null;
}

const LINES = Array.from({ length: SIZE }, (_, i) => i);
const ALL: Cell[] = LINES.flatMap((row) => LINES.map((col) => ({ row, col })));

/** The board is drawn once for each move, never during a drag. */
export const BoardView = memo(function BoardView({ layout, board, scene, drag, clearing }: Props) {
  const { pitch, cell, boardSize, inset } = layout;
  const filled = useMemo(() => ALL.filter((_, i) => board[i] !== 'empty'), [board]);
  const stars = useMemo(() => ALL.filter((_, i) => board[i] === 'star'), [board]);
  const empty = useMemo(() => cellsPath(ALL, pitch, cell, inset), [pitch, cell, inset]);

  return (
    <View
      accessibilityLabel="8 by 8 board"
      style={[styles.board, { width: boardSize, height: boardSize }]}
    >
      <Svg width={boardSize} height={boardSize} style={styles.layer}>
        <Path d={empty} fill={colors.cell} />
      </Svg>
      <Blocks layout={layout} scene={scene} cells={filled} stars={stars} />
      {LINES.map((n) => (
        <LineGlow key={`r${n}`} layout={layout} lit={drag.litRows} n={n} row />
      ))}
      {LINES.map((n) => (
        <LineGlow key={`c${n}`} layout={layout} lit={drag.litCols} n={n} />
      ))}
      {clearing && (
        <FadeAway key={clearing.id}>
          <Blocks layout={layout} scene={scene} cells={clearing.cells} stars={clearing.stars} />
        </FadeAway>
      )}
    </View>
  );
});

interface BlocksProps {
  layout: Layout;
  scene: Scene;
  cells: Cell[];
  stars: Cell[];
}

/** Filled cells: small windows onto the scene behind the board. */
const Blocks = memo(function Blocks({ layout, scene, cells, stars }: BlocksProps) {
  const { pitch, cell, boardSize, inset } = layout;
  const paths = useMemo(
    () => ({
      edge: cellsPath(cells, pitch, cell, inset),
      window: cellsPath(cells, pitch, cell, inset, 1),
      // The shade keeps the white star clear on the bright sun.
      shade: cellsPath(stars, pitch, cell, inset, 1),
      stars: stars
        .map((c) =>
          starPath(inset + c.col * pitch + cell / 2, inset + c.row * pitch + cell / 2, cell * 0.29),
        )
        .join(''),
    }),
    [cells, stars, pitch, cell, inset],
  );
  return (
    <Svg width={boardSize} height={boardSize} style={styles.layer}>
      <Path d={paths.edge} fill="#FFFFFF" fillOpacity={0.38} />
      <SceneWindow scene={scene} path={paths.window} size={boardSize} />
      <Path d={paths.shade} fill={colors.textDark} fillOpacity={0.3} />
      <Path
        d={paths.stars}
        fill={colors.text}
        stroke={colors.text}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </Svg>
  );
});

function starPath(cx: number, cy: number, r: number): string {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const length = i % 2 ? r * 0.5 : r;
    return `${(cx + Math.cos(angle) * length).toFixed(2)} ${(cy + Math.sin(angle) * length).toFixed(2)}`;
  });
  return `M${points.join('L')}Z`;
}

/** Lights up a row or column that would clear. */
function LineGlow({
  layout,
  lit,
  n,
  row,
}: {
  layout: Layout;
  lit: DragState['litRows'];
  n: number;
  row?: boolean;
}) {
  const { pitch, cell, inset } = layout;
  const long = pitch * SIZE - (pitch - cell) + 4;
  const across = inset + n * pitch - 2;
  const style = useAnimatedStyle(() => ({ opacity: lit.get() & (1 << n) ? 1 : 0 }));
  return (
    <Animated.View
      style={[
        styles.glow,
        { borderRadius: cell * 0.18 + 2 },
        row
          ? { left: inset - 2, top: across, width: long, height: cell + 4 }
          : { left: across, top: inset - 2, width: cell + 4, height: long },
        style,
      ]}
    />
  );
}

/** Fades cleared cells away while they drift up a little. */
function FadeAway({ children }: { children: React.ReactNode }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withTiming(1, { duration: 380 }));
  }, [progress]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.get(),
    transform: [{ translateY: -12 * progress.get() }],
  }));
  return <Animated.View style={[styles.layer, styles.noTouch, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  board: { borderRadius: radius, backgroundColor: colors.board },
  layer: { position: 'absolute', left: 0, top: 0 },
  noTouch: { pointerEvents: 'none' },
  glow: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: 'rgba(255,255,255,0.18)',
    pointerEvents: 'none',
  },
});
