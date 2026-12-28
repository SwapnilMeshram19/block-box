import { parseBoard, play, SIZE, startLevel } from '../game';
import { LEVELS } from '../levels';
import { SOLUTIONS } from './solutions';

it('numbers the levels in order', () => {
  expect(LEVELS.map((l) => l.id)).toEqual(LEVELS.map((_, i) => i + 1));
});

describe.each(LEVELS.map((l) => [l.id, l] as const))('level %i', (_id, level) => {
  it('starts with a goal and no line already full', () => {
    const board = parseBoard(level.board);
    const at = (r: number, c: number) => board[r * SIZE + c] !== 'empty';
    const line = Array.from({ length: SIZE }, (_, i) => i);
    expect(board.some((c) => c === 'star' || c === 'ice')).toBe(true);
    expect(line.some((r) => line.every((c) => at(r, c)))).toBe(false);
    expect(line.some((c) => line.every((r) => at(r, c)))).toBe(false);
  });

  it('can be won with three stars, using the real game rules', () => {
    let state = startLevel(level);
    for (const [slot, row, col] of SOLUTIONS[level.id]!) {
      const result = play(state, { slot, row, col });
      expect(result).not.toBeNull();
      state = result!.state;
    }
    expect(state.status).toBe('won');
    expect(state.movesUsed).toBeLessThanOrEqual(level.threeStars);
    expect(level.threeStars).toBeLessThan(level.twoStars);
    expect(level.twoStars).toBeLessThan(level.pieces.length);
  });
});
