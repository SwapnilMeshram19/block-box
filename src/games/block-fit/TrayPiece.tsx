import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import type { Scene } from '@/ui/scenes';
import { colors } from '@/ui/theme';
import { linesAt, snap, type DragState } from './drag';
import type { Layout } from './layout';
import { PIECES, type PieceId } from './pieces';
import { SceneWindow } from './SceneWindow';
import { cellsPath, piecePath } from './shapes';

interface Props {
  layout: Layout;
  slot: number;
  piece: PieceId;
  scene: Scene;
  drag: DragState;
  /** False when the piece fits nowhere on the board. */
  usable: boolean;
  onLift: () => void;
  onDrop: (slot: number, row: number, col: number) => void;
}

/** Space between the finger and the piece, so the finger does not hide it. */
const FINGER_GAP = 44;
/** White edge of a piece in the hand. The drawing has this much space around it. */
const EDGE = 3;
const SETTLE = { damping: 22, stiffness: 260 };
const NONE = -99;

export const TrayPiece = memo(function TrayPiece(props: Props) {
  const { layout, slot, piece, scene, drag, usable, onLift, onDrop } = props;
  const { filled, litRows, litCols } = drag;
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
  /** Last checked place in half cells, and the place on the board where the piece would land. */
  const checkedRow = useSharedValue(NONE);
  const checkedCol = useSharedValue(NONE);
  const landRow = useSharedValue(NONE);
  const landCol = useSharedValue(NONE);

  const pan = usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    onActivate: (e) => {
      'worklet';
      grabX.set(e.x - e.translationX - layout.slotWidth / 2);
      grabY.set(e.y - e.translationY - layout.trayHeight / 2);
      checkedRow.set(NONE);
      lift.set(withTiming(1, { duration: 120 }));
      scheduleOnRN(onLift);
    },
    onUpdate: (e) => {
      'worklet';
      dx.set(e.translationX);
      dy.set(e.translationY);
      const x = slotCx + e.translationX + grabX.get() - width / 2;
      const y = slotCy + e.translationY + grabY.get() - height - FINGER_GAP;
      const row = Math.round(((y - boardY - inset) / pitch) * 2) / 2;
      const col = Math.round(((x - boardX - inset) / pitch) * 2) / 2;
      if (row === checkedRow.get() && col === checkedCol.get()) return;
      checkedRow.set(row);
      checkedCol.set(col);
      const spot = snap(filled.get(), cells, row, col);
      const lines = spot ? linesAt(filled.get(), cells, spot.row, spot.col) : { rows: 0, cols: 0 };
      landRow.set(spot ? spot.row : NONE);
      landCol.set(spot ? spot.col : NONE);
      litRows.set(lines.rows);
      litCols.set(lines.cols);
    },
    onDeactivate: (e) => {
      'worklet';
      const row = landRow.get();
      const col = landCol.get();
      landRow.set(NONE);
      landCol.set(NONE);
      litRows.set(0);
      litCols.set(0);
      if (e.canceled || row === NONE) {
        lift.set(withTiming(0, { duration: 180 }));
        dx.set(withSpring(0, SETTLE));
        dy.set(withSpring(0, SETTLE));
        return;
      }
      // Slide into place. React then takes this piece away and draws it on the board.
      const x = boardX + inset + col * pitch;
      const y = boardY + inset + row * pitch;
      dx.set(withTiming(x + width / 2 - slotCx - grabX.get(), { duration: 60 }));
      dy.set(withTiming(y + height + FINGER_GAP - slotCy - grabY.get(), { duration: 60 }));
      scheduleOnRN(onDrop, slot, row, col);
    },
  });

  // Only this one view moves with the finger.
  const pieceStyle = useAnimatedStyle(() => {
    const up = lift.get();
    return {
      transform: [
        { translateX: slotCx + dx.get() + up * grabX.get() - width / 2 - EDGE },
        {
          translateY:
            slotCy + dy.get() + up * (grabY.get() - height / 2 - FINGER_GAP) - height / 2 - EDGE,
        },
        { scale: interpolate(up, [0, 1], [restScale, 1]) },
      ],
    };
  });
  const edgeStyle = useAnimatedStyle(() => ({ opacity: lift.get() }));
  const ghostStyle = useAnimatedStyle(() => {
    const shown = landRow.get() !== NONE;
    return {
      opacity: shown ? 1 : 0,
      transform: [
        { translateX: shown ? boardX + inset + landCol.get() * pitch : 0 },
        { translateY: shown ? boardY + inset + landRow.get() * pitch : 0 },
      ],
    };
  });

  const paths = useMemo(() => {
    const r = Math.round(layout.cell * 0.18);
    return {
      block: piecePath(cells, pitch, r, EDGE),
      edge: piecePath(cells, pitch, r, EDGE, EDGE),
      ghost: cellsPath(cells, pitch, layout.cell, 0),
    };
  }, [cells, pitch, layout.cell]);

  // The part of the scene with the brightest colours, a different part for each slot.
  const sceneX = EDGE - ((boardSize - width) * slot) / 2;
  const sceneY = EDGE - Math.min(boardSize * 0.3, boardSize - height);
  const box = { width: width + EDGE * 2, height: height + EDGE * 2 };

  return (
    <>
      <Animated.View style={[styles.free, { width, height }, ghostStyle]}>
        <Svg width={width} height={height}>
          <Path d={paths.ghost} fill="#FFFFFF" fillOpacity={0.4} />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.free, box, pieceStyle]}>
        <Animated.View style={[styles.free, edgeStyle]}>
          <Svg {...box}>
            <Path d={paths.edge} fill={colors.text} />
          </Svg>
        </Animated.View>
        <Svg {...box} style={[styles.free, !usable && styles.unusable]}>
          <SceneWindow scene={scene} path={paths.block} size={boardSize} x={sceneX} y={sceneY} />
        </Svg>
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
  free: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' },
  unusable: { opacity: 0.35 },
  touch: { position: 'absolute' },
});
