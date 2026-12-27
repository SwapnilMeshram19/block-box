import { solve } from '../../../../scripts/solver';
import { parseBoard, play, startLevel } from '../game';
import { LEVELS } from '../levels';

it('numbers the levels in order', () => {
  expect(LEVELS.map((l) => l.id)).toEqual(LEVELS.map((_, i) => i + 1));
});

describe.each(LEVELS.map((l) => [l.id, l] as const))('level %i', (_id, level) => {
  it('starts with a goal and no line already full', () => {
    const board = parseBoard(level.board);
    const at = (r: number, c: number) => board[r * 8 + c] !== 'empty';
    const eight = [0, 1, 2, 3, 4, 5, 6, 7];
    expect(board.some((c) => c === 'star' || c === 'ice')).toBe(true);
    expect(eight.some((r) => eight.every((c) => at(r, c)))).toBe(false);
    expect(eight.some((c) => eight.every((r) => at(r, c)))).toBe(false);
  });

  it('can be won with three stars, using the real game rules', () => {
    const moves = solve(level, 600);
    expect(moves).not.toBeNull();
    let state = startLevel(level);
    for (const move of moves!) {
      const result = play(state, move);
      expect(result).not.toBeNull();
      state = result!.state;
    }
    expect(state.status).toBe('won');
    expect(state.movesUsed).toBeLessThanOrEqual(level.threeStars);
    expect(level.threeStars).toBeLessThan(level.twoStars);
    expect(level.twoStars).toBeLessThan(level.pieces.length);
  });
});
