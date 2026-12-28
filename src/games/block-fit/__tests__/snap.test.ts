import { linesAt, snap, toFilled } from '../snap';
import { canPlace, linesFrom, parseBoard, SIZE } from '../game';
import { LEVELS } from '../levels';
import { PIECE_IDS, PIECES } from '../pieces';

const bits = (n: number) => Array.from({ length: SIZE }, (_, i) => i).filter((i) => n & (1 << i));

it('agrees with the game rules for every piece, place and level', () => {
  for (const level of LEVELS) {
    const board = parseBoard(level.board);
    const filled = toFilled(board);
    for (const id of PIECE_IDS) {
      const { cells } = PIECES[id];
      for (let row = -1; row <= SIZE; row++) {
        for (let col = -1; col <= SIZE; col++) {
          const spot = snap(filled, cells, row, col);
          const exact = spot?.row === row && spot.col === col;
          expect(exact).toBe(canPlace(board, id, row, col));
          if (spot) expect(canPlace(board, id, spot.row, spot.col)).toBe(true);
          if (!exact) continue;
          const { rows, cols } = linesAt(filled, cells, row, col);
          expect({ rows: bits(rows), cols: bits(cols) }).toEqual(linesFrom(board, id, row, col));
        }
      }
    }
  }
});

it('snaps to a place close by, and not further', () => {
  const filled = Array<number>(SIZE * SIZE).fill(0);
  expect(snap(filled, PIECES.h2.cells, 2.4, 3.2)).toEqual({ row: 2, col: 3 });
  expect(snap(filled, PIECES.h2.cells, -1, 0)).toEqual({ row: 0, col: 0 });
  expect(snap(filled, PIECES.h2.cells, -1.5, 0)).toBeNull();
});
