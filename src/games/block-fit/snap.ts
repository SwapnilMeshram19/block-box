/** Where a piece would land and what it would clear. Fast enough to run while the finger moves. */
import { SIZE, type Board } from './game';
import type { Cell } from './pieces';

/** How far, in cells, a piece can be from a free place and still snap to it. */
const SNAP = 1.25;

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

/** The nearest place where the piece fits, if one is close enough. */
export function snap(
  filled: number[],
  cells: readonly Cell[],
  row: number,
  col: number,
): Cell | null {
  'worklet';
  let best: Cell | null = null;
  let bestDistance = SNAP;
  for (let r = Math.floor(row) - 1; r <= Math.ceil(row) + 1; r++) {
    for (let c = Math.floor(col) - 1; c <= Math.ceil(col) + 1; c++) {
      const distance = Math.hypot(r - row, c - col);
      if (distance < bestDistance && fits(filled, cells, r, c)) {
        best = { row: r, col: c };
        bestDistance = distance;
      }
    }
  }
  return best;
}

/** Rows and columns that the piece would fill at this place. */
export function linesAt(filled: number[], cells: readonly Cell[], row: number, col: number) {
  'worklet';
  const next = filled.slice();
  let inRows = 0;
  let inCols = 0;
  for (const c of cells) {
    next[(row + c.row) * SIZE + col + c.col] = 1;
    inRows |= 1 << (row + c.row);
    inCols |= 1 << (col + c.col);
  }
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
  return { rows: rows & inRows, cols: cols & inCols };
}
