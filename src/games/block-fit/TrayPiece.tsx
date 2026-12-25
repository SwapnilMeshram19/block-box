import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Scene } from '@/ui/scenes';
import { colors } from '@/ui/theme';
import type { Layout } from './layout';
import { PIECES, type Cell, type PieceId } from './pieces';

interface Props {
  layout: Layout;
  slot: number;
  piece: PieceId;
  scene: Scene;
  /** False when the piece fits nowhere on the board. */
  usable: boolean;
  onLift: () => void;
  /** Place of the piece in cells. It can be between two cells. Rounded to half cells. */
  onHover: (slot: number, row: number, col: number) => void;
  onDrop: (slot: number, row: number, col: number) => void;
  onCancel: () => void;
}

/** Space between the finger and the piece, so the finger does not hide it. */
const FINGER_GAP = 44;
const EDGE = 3;
const SETTLE = { damping: 22, stiffness: 260 };

export const TrayPiece = memo(function TrayPiece(props: Props) {
  const { layout, slot, piece, scene, usable, onLift, onHover, onDrop, onCancel } = props;
  const { pitch, boardSize, boardX, boardY, inset } = layout;
  const { rows, cols, cells } = PIECES[piece];
  const width = cols * pitch;
  const height = rows * pitch;

  const slotX = layout.trayX + slot * layout.slotWidth;
  const slotCx = slotX + layout.slotWidth / 2;
  const slotCy = layout.trayY + layout.trayHeight / 2;
  const restScale = Math.min(
    0.66,
    (layout.slotWidth - 14) / width,
    (layout.trayHeight - 24) / height,
  );

  const lift = useSharedValue(0);
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const grabX = useSharedValue(0);
  const grabY = useSharedValue(0);
  const lastRow = useSharedValue(-99);
  const lastCol = useSharedValue(-99);

  /** Top left corner of the piece at full size. */
  const left = () => {
    'worklet';
    return slotCx + dx.get() + lift.get() * grabX.get() - width / 2;
  };
  const top = () => {
    'worklet';
    return slotCy + dy.get() + lift.get() * (grabY.get() - height / 2 - FINGER_GAP) - height / 2;
  };

  const goHome = () => {
    'worklet';
    lift.set(withTiming(0, { duration: 180 }));
    dx.set(withSpring(0, SETTLE));
    dy.set(withSpring(0, SETTLE));
  };

  /** Where the piece will be once the lift has finished, in cells. */
  const cellAt = (tx: number, ty: number) => {
    'worklet';
    const x = slotCx + tx + grabX.get() - width / 2;
    const y = slotCy + ty + grabY.get() - height - FINGER_GAP;
    return {
      row: Math.round(((y - boardY - inset) / pitch) * 2) / 2,
      col: Math.round(((x - boardX - inset) / pitch) * 2) / 2,
    };
  };

  const pan = usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    onActivate: (e) => {
      'worklet';
      grabX.set(e.x - e.translationX - layout.slotWidth / 2);
      grabY.set(e.y - e.translationY - layout.trayHeight / 2);
      lastRow.set(-99);
      lift.set(withTiming(1, { duration: 120 }));
      scheduleOnRN(onLift);
    },
    onUpdate: (e) => {
      'worklet';
      dx.set(e.translationX);
      dy.set(e.translationY);
      const { row, col } = cellAt(e.translationX, e.translationY);
      if (row !== lastRow.get() || col !== lastCol.get()) {
        lastRow.set(row);
        lastCol.set(col);
        scheduleOnRN(onHover, slot, row, col);
      }
    },
    onDeactivate: (e) => {
      'worklet';
      // The board hides this piece if the drop is allowed. If not, it is on its way back already.
      goHome();
      if (e.canceled) {
        scheduleOnRN(onCancel);
        return;
      }
      const { row, col } = cellAt(e.translationX, e.translationY);
      scheduleOnRN(onDrop, slot, row, col);
    },
  });

  const pieceStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: left() },
      { translateY: top() },
      { scale: interpolate(lift.get(), [0, 1], [restScale, 1]) },
    ],
    zIndex: lift.get() > 0 ? 10 : 1,
  }));
  const edgeStyle = useAnimatedStyle(() => ({ opacity: lift.get() }));

  // The scene stays still behind the piece while the piece moves, like looking through a window.
  // In the tray the piece shows the middle of the scene, where the colours are brightest.
  const sceneStyle = useAnimatedStyle(() => {
    const maxX = boardSize - width;
    const maxY = boardSize - height;
    const x = Math.min(Math.max(left() - boardX, 0), maxX);
    const y = Math.min(Math.max(top() - boardY, 0), maxY);
    const restY = Math.min(boardSize * 0.3, maxY);
    return {
      transform: [{ translateX: -x }, { translateY: -(restY + (y - restY) * lift.get()) }],
    };
  });

  const has = (row: number, col: number) => cells.some((c) => c.row === row && c.col === col);
  /** Round only the outside corners, so the cells of a piece look like one block. */
  const corners = (c: Cell, r: number) => {
    const up = has(c.row - 1, c.col);
    const down = has(c.row + 1, c.col);
    const before = has(c.row, c.col - 1);
    const after = has(c.row, c.col + 1);
    return {
      borderTopLeftRadius: up || before ? 0 : r,
      borderTopRightRadius: up || after ? 0 : r,
      borderBottomLeftRadius: down || before ? 0 : r,
      borderBottomRightRadius: down || after ? 0 : r,
    };
  };
  /** A small overlap hides the thin line between two cells of the same piece. */
  const size = (c: Cell) => ({
    width: pitch + (has(c.row, c.col + 1) ? 1 : 0),
    height: pitch + (has(c.row + 1, c.col) ? 1 : 0),
  });
  const cornerRadius = Math.round(layout.cell * 0.18);

  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[styles.piece, { width, height, opacity: usable ? 1 : 0.35 }, pieceStyle]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, edgeStyle]}>
          {cells.map((c) => (
            <View
              key={`${c.row}-${c.col}`}
              style={[
                styles.edge,
                {
                  left: c.col * pitch - EDGE,
                  top: c.row * pitch - EDGE,
                  width: pitch + EDGE * 2,
                  height: pitch + EDGE * 2,
                },
                corners(c, cornerRadius + EDGE),
              ]}
            />
          ))}
        </Animated.View>
        {cells.map((c) => (
          <View
            key={`${c.row}-${c.col}`}
            style={[
              styles.window,
              { left: c.col * pitch, top: c.row * pitch },
              size(c),
              corners(c, cornerRadius),
            ]}
          >
            <View style={{ position: 'absolute', left: -c.col * pitch, top: -c.row * pitch }}>
              <Animated.Image
                source={scene.board}
                fadeDuration={0}
                style={[{ width: boardSize, height: boardSize }, sceneStyle]}
              />
            </View>
          </View>
        ))}
      </Animated.View>
      <GestureDetector gesture={pan}>
        <View
          accessibilityLabel={`Piece ${slot + 1}, drag it to the board`}
          testID={`piece-${slot}`}
          style={[
            styles.touch,
            { left: slotX, top: layout.trayY, width: layout.slotWidth, height: layout.trayHeight },
          ]}
        />
      </GestureDetector>
    </>
  );
});

const styles = StyleSheet.create({
  piece: { position: 'absolute', left: 0, top: 0 },
  edge: { position: 'absolute', backgroundColor: colors.text },
  window: { position: 'absolute', overflow: 'hidden' },
  touch: { position: 'absolute', zIndex: 20 },
});
