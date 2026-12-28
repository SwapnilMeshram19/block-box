import { dealPieces } from '../endless';
import { canPlace, fitsAnywhere, parseBoard, play, SIZE, startEndless, type Deal } from '../game';

function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

it('deals pieces that can be used, even on a nearly full board', () => {
  const board = parseBoard(
    Array.from({ length: SIZE }, (_, r) => '#'.repeat(r) + '.' + '#'.repeat(SIZE - 1 - r)),
  );
  for (let seed = 1; seed < 50; seed++) {
    const tray = dealPieces(board, seeded(seed));
    expect(tray).toHaveLength(3);
    expect(tray.some((id) => fitsAnywhere(board, id))).toBe(true);
  }
});

it('goes on after the third piece, never wins, and ends only when nothing fits', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const random = seeded(seed);
    const deal: Deal = (board) => dealPieces(board, random);
    let state = startEndless(deal);
    while (state.status === 'playing') {
      const moves = state.tray.flatMap((id, slot) =>
        id
          ? Array.from({ length: SIZE * SIZE }, (_, i) => ({
              slot,
              row: Math.floor(i / SIZE),
              col: i % SIZE,
            })).filter((m) => canPlace(state.board, id, m.row, m.col))
          : [],
      );
      expect(moves.length).toBeGreaterThan(0);
      state = play(state, moves[Math.floor(random() * moves.length)]!, deal)!.state;
    }
    expect(state.status).toBe('noSpace');
    expect(state.movesUsed).toBeGreaterThan(3);
    expect(state.tray.some((id) => id && fitsAnywhere(state.board, id))).toBe(false);
  }
});
