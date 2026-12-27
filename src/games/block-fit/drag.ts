/**
 * Everything that happens while a piece moves. It runs on the phone's UI thread ("worklet") and
 * changes only shared values, which Skia draws straight away. React does no work during a drag.
 * The rules in game.ts still decide every move.
 */
import { useMemo } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  Easing,
  makeMutable,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { TRAY_SIZE, type Board } from './game';
import type { Layout } from './layout';
import { PIECES, type Cell, type PieceId } from './pieces';
import { linesAt, snap, toFilled } from './snap';

export const NONE = -99;

/**
 * How a drag feels. The piece floats above the finger so that it stays in view, and it moves a
 * little further than the finger, so the top of the board is easy to reach with one thumb.
 */
const GAP_CELLS = 1.4;
const GAIN_X = 1.1;
const GAIN_Y = 1.25;
const LIFT = { duration: 90, easing: Easing.out(Easing.quad) };
const HOME = { duration: 170, easing: Easing.out(Easing.cubic) };
const SETTLE = { duration: 50, easing: Easing.out(Easing.quad) };

/** Where one tray piece is. */
export interface Motion {
  /** 0 in the tray, 1 in the hand. */
  lift: SharedValue<number>;
  dx: SharedValue<number>;
  dy: SharedValue<number>;
  /** Where the finger took hold, from the middle of the slot. */
  grabX: SharedValue<number>;
  grabY: SharedValue<number>;
}

export interface DragState {
  /** 1 for a filled cell, 0 for an empty one. */
  filled: SharedValue<number[]>;
  /** The slot in the hand, or NONE. Only one piece moves at a time. */
  active: SharedValue<number>;
  /** Where the piece in the hand would land, or NONE. */
  landRow: SharedValue<number>;
  landCol: SharedValue<number>;
  /** Lines that would clear. Bit n is row or column n. */
  litRows: SharedValue<number>;
  litCols: SharedValue<number>;
  /** Two sets of three. A new tray uses the other set, so it never starts where an old piece was. */
  motions: Motion[];
}

export function useDragState(board: Board): DragState {
  const filled = useSharedValue(toFilled(board));
  const active = useSharedValue(NONE);
  const landRow = useSharedValue(NONE);
  const landCol = useSharedValue(NONE);
  const litRows = useSharedValue(0);
  const litCols = useSharedValue(0);
  return useMemo(
    () => ({
      filled,
      active,
      landRow,
      landCol,
      litRows,
      litCols,
      motions: Array.from({ length: TRAY_SIZE * 2 }, () => ({
        lift: makeMutable(0),
        dx: makeMutable(0),
        dy: makeMutable(0),
        grabX: makeMutable(0),
        grabY: makeMutable(0),
      })),
    }),
    [filled, active, landRow, landCol, litRows, litCols],
  );
}

export const motionFor = (drag: DragState, batch: number, slot: number): Motion =>
  drag.motions[(batch % 2) * TRAY_SIZE + slot]!;

export function resetMotion(m: Motion) {
  for (const value of [m.lift, m.dx, m.dy, m.grabX, m.grabY]) value.set(0);
}

/** Middle of a slot, in the play area. */
export function slotCentre(layout: Layout, slot: number) {
  'worklet';
  return {
    x: layout.trayX + (slot + 0.5) * layout.slotWidth,
    y: layout.trayY + layout.trayHeight / 2,
  };
}

/** Top left corner of a piece at full size, in the play area. */
export function pieceCorner(layout: Layout, slot: number, piece: PieceId, m: Motion, lift: number) {
  'worklet';
  const { rows, cols } = PIECES[piece];
  const { pitch } = layout;
  const centre = slotCentre(layout, slot);
  return {
    x: centre.x + lift * m.grabX.get() + m.dx.get() - (cols * pitch) / 2,
    y:
      centre.y +
      lift * (m.grabY.get() - (rows / 2 + GAP_CELLS) * pitch) +
      m.dy.get() -
      (rows * pitch) / 2,
  };
}

interface GestureOptions {
  layout: Layout;
  slot: number;
  piece: PieceId;
  drag: DragState;
  motion: Motion;
  onLift: () => void;
  onDrop: (slot: number, row: number, col: number) => void;
}

export function usePieceGesture({
  layout,
  slot,
  piece,
  drag,
  motion,
  onLift,
  onDrop,
}: GestureOptions) {
  const { filled, active, landRow, landCol, litRows, litCols } = drag;
  const { lift, dx, dy, grabX, grabY } = motion;
  const { cells } = PIECES[piece];
  const { pitch, boardX, boardY, inset } = layout;

  const land = (spot: Cell | null) => {
    'worklet';
    const row = spot ? spot.row : NONE;
    const col = spot ? spot.col : NONE;
    if (row === landRow.get() && col === landCol.get()) return;
    const lines = spot ? linesAt(filled.get(), cells, row, col) : { rows: 0, cols: 0 };
    landRow.set(row);
    landCol.set(col);
    litRows.set(lines.rows);
    litCols.set(lines.cols);
  };

  return usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    shouldCancelWhenOutside: false,
    // The piece jumps to the hand on touch, before the finger moves.
    onBegin: (e) => {
      'worklet';
      if (active.get() !== NONE) return;
      active.set(slot);
      grabX.set(e.x - layout.slotWidth / 2);
      grabY.set(e.y - layout.trayHeight / 2);
      lift.set(withTiming(1, LIFT));
      scheduleOnRN(onLift);
    },
    onUpdate: (e) => {
      'worklet';
      if (active.get() !== slot) return;
      // Measured from the first touch. The gesture's own distance leaves out the first small move.
      dx.set((e.x - layout.slotWidth / 2 - grabX.get()) * GAIN_X);
      dy.set((e.y - layout.trayHeight / 2 - grabY.get()) * GAIN_Y);
      const at = pieceCorner(layout, slot, piece, motion, 1);
      land(
        snap(filled.get(), cells, (at.y - boardY - inset) / pitch, (at.x - boardX - inset) / pitch),
      );
    },
    onFinalize: (e) => {
      'worklet';
      if (active.get() !== slot) return;
      const row = landRow.get();
      const col = landCol.get();
      active.set(NONE);
      land(null);
      if (e.canceled || row === NONE) {
        lift.set(withTiming(0, HOME));
        dx.set(withTiming(0, HOME));
        dy.set(withTiming(0, HOME));
        return;
      }
      // Slide the last bit into place. The board then draws the piece, and this one goes away.
      const at = pieceCorner(layout, slot, piece, motion, 1);
      dx.set(withTiming(dx.get() + boardX + inset + col * pitch - at.x, SETTLE));
      dy.set(withTiming(dy.get() + boardY + inset + row * pitch - at.y, SETTLE));
      scheduleOnRN(onDrop, slot, row, col);
    },
  });
}
