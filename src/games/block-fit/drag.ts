/**
 * Work done while a piece moves. It runs on the phone's UI thread ("worklet"), so a drag never waits
 * for React. The rules in game.ts still decide every move.
 */
import type { SharedValue } from 'react-native-reanimated';

import { SIZE, type Board } from './game';
import type { Cell } from './pieces';

export interface DragState {
  /** 1 for a filled cell, 0 for an empty one. */
  filled: SharedValue<number[]>;
  /** Lines that would clear. Bit n is row or column n. */
  litRows: SharedValue<number>;
  litCols: SharedValue<number>;
}

export const toFilled = (board: Board): number[] => board.map((c) => (c === 'empty' ? 0 : 1));

function fits(filled: number[], cells: readonly Cell[], row: number, col: number): boolean {
  'worklet';
  for (const c of cells) {
    const r = row + c.row;
    const k = col + c.col;
    if (r < 0 || k < 0 || r >= SIZE || k >= SIZE || filled[r * SIZE + k]) return false;
  }
  return true;
}

/** The nearest place that fits, if the piece is less than one cell away from it. */
export function snap(
  filled: number[],
  cells: readonly Cell[],
  row: number,
  col: number,
): Cell | null {
  'worklet';
  let best: Cell | null = null;
  let bestDistance = 0.8;
  for (let r = Math.floor(row); r <= Math.ceil(row); r++) {
    for (let c = Math.floor(col); c <= Math.ceil(col); c++) {
      const distance = Math.hypot(r - row, c - col);
      if (distance < bestDistance && fits(filled, cells, r, c)) {
        best = { row: r, col: c };
        bestDistance = distance;
      }
    }
  }
  return best;
}

/** Rows and columns that would be full with the piece at this place. */
export function linesAt(filled: number[], cells: readonly Cell[], row: number, col: number) {
  'worklet';
  const next = filled.slice();
  for (const c of cells) next[(row + c.row) * SIZE + col + c.col] = 1;
  let rows = 0;
  let cols = 0;
  for (let i = 0; i < SIZE; i++) {
    let rowFull = true;
    let colFull = true;
    for (let j = 0; j < SIZE; j++) {
      if (!next[i * SIZE + j]) rowFull = false;
      if (!next[j * SIZE + i]) colFull = false;
    }
    if (rowFull) rows |= 1 << i;
    if (colFull) cols |= 1 << i;
  }
  return { rows, cols };
}
