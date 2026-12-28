import {
  canPlace,
  linesFrom,
  movesLeft,
  parseBoard,
  play,
  rating,
  startLevel,
  type Level,
} from '../game';

const EMPTY = Array<string>(10).fill('..........');
const make = (over: Partial<Level>): Level => ({
  id: 99,
  board: [...EMPTY.slice(0, 9), '*.........'],
  pieces: ['h2', 'h3', 'v2', 'h4'],
  threeStars: 2,
  twoStars: 3,
  ...over,
});

const mustPlay = (...args: Parameters<typeof play>) => {
  const result = play(...args);
  if (!result) throw new Error('move was refused');
  return result;
};

describe('placing pieces', () => {
  const board = parseBoard([...EMPTY.slice(0, 9), '#.........']);

  it('accepts empty cells and refuses filled ones', () => {
    expect(canPlace(board, 'h2', 9, 1)).toBe(true);
    expect(canPlace(board, 'h2', 9, 0)).toBe(false);
  });

  it('refuses places outside the board', () => {
    expect(canPlace(board, 'h2', 0, 9)).toBe(false);
    expect(canPlace(board, 'h2', -1, 0)).toBe(false);
    expect(canPlace(board, 'v3', 8, 3)).toBe(false);
  });

  it('refuses an empty slot and leaves the old state alone', () => {
    const start = startLevel(make({}));
    const { state } = mustPlay(start, { slot: 0, row: 0, col: 0 });
    expect(state.tray).toEqual([null, 'h3', 'v2']);
    expect(start.tray[0]).toBe('h2');
    expect(play(state, { slot: 0, row: 3, col: 3 })).toBeNull();
  });
});

describe('clearing lines', () => {
  it('clears a full row, collects its star and wins', () => {
    const start = startLevel(make({ board: [...EMPTY.slice(0, 9), '*#######..'] }));
    expect(linesFrom(start.board, 'h2', 9, 8)).toEqual({ rows: [9], cols: [] });
    const { state, cleared } = mustPlay(start, { slot: 0, row: 9, col: 8 });
    expect(cleared).toHaveLength(10);
    expect(state.board.every((c) => c === 'empty')).toBe(true);
    expect(state.status).toBe('won');
  });

  it('clears a row and a column together', () => {
    const board = [...Array<string>(9).fill('.........#'), '*########.'];
    const { cleared } = mustPlay(startLevel(make({ board, pieces: ['one'] })), {
      slot: 0,
      row: 9,
      col: 9,
    });
    expect(cleared).toHaveLength(19);
  });
});

describe('tray and ending', () => {
  it('brings new pieces only when all three are used', () => {
    let { state } = mustPlay(startLevel(make({})), { slot: 0, row: 0, col: 0 });
    state = mustPlay(state, { slot: 1, row: 1, col: 0 }).state;
    expect(state.tray).toEqual([null, null, 'v2']);
    state = mustPlay(state, { slot: 2, row: 2, col: 0 }).state;
    expect(state.tray).toEqual(['h4', null, null]);
    expect(movesLeft(state)).toBe(1);
    expect(mustPlay(state, { slot: 0, row: 5, col: 0 }).state.status).toBe('noMoves');
  });

  it('ends when no piece fits', () => {
    const board = [
      '.#.#.#.#.#',
      '#.#.#.#.#.',
      '.#.#.#.#.#',
      '#.#.#.#.#.',
      '.#.#.#.#.#',
      '#.#.#.#.#.',
      '.#.#.#.#.#',
      '#.#.#.#.#.',
      '.#.#.#.#.#',
      '*.#.#.#.#.',
    ];
    const { state } = mustPlay(startLevel(make({ board, pieces: ['one', 'h2', 'sq2'] })), {
      slot: 0,
      row: 0,
      col: 0,
    });
    expect(state.status).toBe('noSpace');
  });
});

it('gives three, two or one star by moves used', () => {
  const level = make({});
  expect([2, 3, 4].map((n) => rating(level, n))).toEqual([3, 2, 1]);
});

describe('ice, locked blocks and holes', () => {
  const rows = (...last: string[]) => [...EMPTY.slice(last.length), ...last];

  it('breaks ice first, and clears the block with the next line', () => {
    const level = make({ board: rows('~########.'), pieces: ['one', 'h4', 'h3', 'one'] });
    const first = mustPlay(startLevel(level), { slot: 0, row: 9, col: 9 });
    expect(first.broken).toEqual([{ row: 9, col: 0 }]);
    expect(first.cleared).toHaveLength(9);
    expect(first.state).toMatchObject({ iceTotal: 1, iceLeft: 0, status: 'won' });
    expect(first.state.board[90]).toBe('block');
  });

  it('needs both the stars and the ice', () => {
    const level = make({ board: rows('~.........', '*########.') });
    const { state } = mustPlay(startLevel({ ...level, pieces: ['one', 'h4', 'h3'] }), {
      slot: 0,
      row: 9,
      col: 9,
    });
    expect(state).toMatchObject({ starsLeft: 0, iceLeft: 1, status: 'playing' });
  });

  it('keeps locked blocks, and counts them as filled', () => {
    const level = make({ board: rows('@*######..') });
    const { state } = mustPlay(startLevel(level), { slot: 0, row: 9, col: 8 });
    expect(state.status).toBe('won');
    expect(state.board[90]).toBe('locked');
    expect(state.board[91]).toBe('empty');
  });

  it('makes lines shorter where the board has holes', () => {
    const board = parseBoard(rows('__######__', '__..####__'));
    expect(canPlace(board, 'h2', 9, 0)).toBe(false);
    expect(linesFrom(board, 'h2', 9, 2)).toEqual({ rows: [9], cols: [] });
  });
});
