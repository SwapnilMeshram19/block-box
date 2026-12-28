/**
 * Makes candidate Block fit levels and keeps the ones that can be won and are the right difficulty.
 * Usage: npm run levels:make            (prints levels as code; does not change any file)
 *        npm run levels:make -- 12 13   (only these levels)
 */
import { PIECE_IDS, PIECES, type PieceId } from '../src/games/block-fit/pieces';
import { SIZE, type Level, type Move } from '../src/games/block-fit/game';
import { casualWinRate, solve } from './solver';

export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EASY: PieceId[] = [
  'h2',
  'v2',
  'h3',
  'v3',
  'h4',
  'v4',
  'sq2',
  'cornerBL',
  'cornerBR',
  'cornerTL',
  'cornerTR',
];
const MEDIUM: PieceId[] = [
  ...EASY,
  'lRight',
  'lLeft',
  'lFlat',
  'jFlat',
  'tUp',
  'tDown',
  'r23',
  'r32',
];
const ALL = PIECE_IDS;

/** Boards that are not square. '_' is a hole. */
const SHAPES = {
  octagon: [
    '___....___',
    '_........_',
    '_........_',
    '..........',
    '..........',
    '..........',
    '..........',
    '_........_',
    '_........_',
    '___....___',
  ],
  cross: [
    '__......__',
    '__......__',
    '__......__',
    '..........',
    '..........',
    '..........',
    '..........',
    '__......__',
    '__......__',
    '__......__',
  ],
  ring: [
    '..........',
    '..........',
    '..........',
    '..........',
    '....__....',
    '....__....',
    '..........',
    '..........',
    '..........',
    '..........',
  ],
  waist: [
    '..........',
    '..........',
    '..........',
    '_........_',
    '__......__',
    '__......__',
    '_........_',
    '..........',
    '..........',
    '..........',
  ],
  corners: [
    '_........_',
    '..........',
    '..........',
    '..........',
    '..........',
    '..........',
    '..........',
    '..........',
    '..........',
    '_........_',
  ],
};

interface Plan {
  id: number;
  stars: number;
  fill: number;
  pool: PieceId[];
  slack: number;
  win: [number, number];
  solve: [number, number];
  board?: string[];
  ice?: number;
  locked?: number;
  shape?: keyof typeof SHAPES;
}

/** Difficulty rises slowly, with an easier level after each hard one. */
const PLANS: Plan[] = [
  {
    id: 1,
    stars: 2,
    fill: 0,
    pool: EASY,
    slack: 4,
    win: [0.98, 1],
    solve: [2, 2],
    board: [
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '####*..###',
      '###..*####',
    ],
  },
  {
    id: 2,
    stars: 3,
    fill: 0,
    pool: EASY,
    slack: 5,
    win: [0.95, 1],
    solve: [3, 7],
    board: [
      '..........',
      '..........',
      '....##....',
      '....##....',
      '....##....',
      '....##....',
      '....##....',
      '....*#....',
      '##..*#..##',
      '###.#*.###',
    ],
  },
  {
    id: 3,
    stars: 4,
    fill: 0,
    pool: EASY,
    slack: 5,
    win: [0.88, 0.97],
    solve: [4, 10],
    board: [
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '##*....###',
      '###....*##',
      '####*..###',
      '###..*####',
    ],
  },
  { id: 4, stars: 4, fill: 28, pool: EASY, slack: 5, win: [0.85, 0.93], solve: [5, 10] },
  { id: 5, stars: 5, fill: 32, pool: MEDIUM, slack: 5, win: [0.75, 0.85], solve: [6, 12] },
  { id: 6, stars: 4, fill: 26, pool: MEDIUM, slack: 5, win: [0.8, 0.9], solve: [6, 12] },
  { id: 7, stars: 6, fill: 36, pool: MEDIUM, slack: 5, win: [0.65, 0.75], solve: [7, 14] },
  { id: 8, stars: 6, fill: 38, pool: MEDIUM, slack: 4, win: [0.55, 0.65], solve: [7, 14] },
  { id: 9, stars: 5, fill: 32, pool: ALL, slack: 5, win: [0.65, 0.75], solve: [7, 14] },
  { id: 10, stars: 8, fill: 42, pool: ALL, slack: 4, win: [0.4, 0.52], solve: [9, 16] },
  // Ice, first on its own and then with stars.
  {
    id: 11,
    stars: 0,
    fill: 0,
    pool: EASY,
    slack: 5,
    win: [0.93, 1],
    solve: [3, 6],
    board: [
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '####..~###',
      '###~..####',
    ],
  },
  twist(12, { stars: 2, ice: 2, fill: 26, pool: EASY, win: [0.85, 0.95] }),
  twist(13, { stars: 4, ice: 2, fill: 28, pool: EASY, win: [0.78, 0.88] }),
  twist(14, { stars: 4, ice: 4, fill: 32, pool: MEDIUM, win: [0.65, 0.76] }),
  twist(15, { stars: 6, ice: 4, fill: 38, pool: MEDIUM, win: [0.5, 0.62] }),
  twist(16, { stars: 4, ice: 4, fill: 28, pool: MEDIUM, win: [0.7, 0.8] }),
  twist(17, { stars: 6, ice: 4, fill: 36, pool: MEDIUM, win: [0.58, 0.68] }),
  twist(18, { stars: 4, ice: 8, fill: 38, pool: MEDIUM, win: [0.48, 0.6] }),
  twist(19, { stars: 6, ice: 4, fill: 32, pool: ALL, win: [0.6, 0.7] }),
  twist(20, { stars: 8, ice: 6, fill: 42, pool: ALL, win: [0.36, 0.48] }),
  // More ice and fuller boards.
  twist(21, { stars: 4, ice: 4, fill: 28, pool: MEDIUM, win: [0.72, 0.82] }),
  twist(22, { stars: 6, ice: 4, fill: 36, pool: ALL, win: [0.6, 0.7] }),
  twist(23, { stars: 6, ice: 6, fill: 38, pool: ALL, win: [0.52, 0.62] }),
  twist(24, { stars: 4, ice: 10, fill: 38, pool: ALL, win: [0.44, 0.55] }),
  twist(25, { stars: 8, ice: 6, fill: 44, pool: ALL, win: [0.34, 0.45] }),
  twist(26, { stars: 4, ice: 6, fill: 32, pool: ALL, win: [0.62, 0.72] }),
  twist(27, { stars: 8, ice: 4, fill: 38, pool: ALL, win: [0.48, 0.58] }),
  twist(28, { stars: 6, ice: 8, fill: 42, pool: ALL, win: [0.4, 0.5] }),
  twist(29, { stars: 6, ice: 6, fill: 36, pool: ALL, win: [0.52, 0.62] }),
  twist(30, { stars: 8, ice: 8, fill: 48, pool: ALL, win: [0.28, 0.4] }),
  // Locked blocks from 31, and boards with holes from 35.
  twist(31, { stars: 4, locked: 2, fill: 28, pool: EASY, win: [0.78, 0.9] }),
  twist(32, { stars: 6, locked: 2, fill: 32, pool: MEDIUM, win: [0.62, 0.74] }),
  twist(33, { stars: 4, ice: 4, locked: 2, fill: 32, pool: MEDIUM, win: [0.55, 0.66] }),
  twist(34, { stars: 6, ice: 2, locked: 4, fill: 38, pool: ALL, win: [0.42, 0.54] }),
  twist(35, { stars: 4, fill: 26, shape: 'octagon', pool: EASY, win: [0.75, 0.86] }),
  twist(36, { stars: 6, fill: 28, shape: 'corners', pool: MEDIUM, win: [0.6, 0.72] }),
  twist(37, { stars: 4, ice: 4, fill: 28, shape: 'cross', pool: EASY, win: [0.52, 0.64] }),
  twist(38, { stars: 6, ice: 2, fill: 32, shape: 'ring', pool: MEDIUM, win: [0.44, 0.56] }),
  twist(39, { stars: 4, ice: 2, fill: 26, shape: 'waist', pool: EASY, win: [0.6, 0.72] }),
  twist(40, { stars: 8, ice: 6, locked: 4, fill: 44, pool: ALL, win: [0.28, 0.4] }),
  // Everything together.
  twist(41, {
    stars: 4,
    ice: 2,
    locked: 2,
    fill: 26,
    shape: 'corners',
    pool: EASY,
    win: [0.64, 0.76],
  }),
  twist(42, {
    stars: 4,
    ice: 4,
    locked: 4,
    fill: 32,
    shape: 'octagon',
    pool: EASY,
    win: [0.5, 0.62],
  }),
  twist(43, {
    stars: 6,
    ice: 4,
    locked: 2,
    fill: 32,
    shape: 'ring',
    pool: MEDIUM,
    win: [0.42, 0.54],
  }),
  twist(44, {
    stars: 6,
    ice: 6,
    locked: 2,
    fill: 36,
    shape: 'corners',
    pool: ALL,
    win: [0.34, 0.46],
  }),
  twist(45, {
    stars: 6,
    ice: 4,
    locked: 2,
    fill: 32,
    shape: 'cross',
    pool: EASY,
    win: [0.28, 0.4],
  }),
  twist(46, {
    stars: 4,
    ice: 4,
    locked: 2,
    fill: 28,
    shape: 'waist',
    pool: EASY,
    win: [0.52, 0.64],
  }),
  twist(47, { stars: 6, ice: 6, locked: 4, fill: 38, pool: ALL, win: [0.36, 0.48] }),
  twist(48, {
    stars: 6,
    ice: 6,
    locked: 2,
    fill: 36,
    shape: 'octagon',
    pool: MEDIUM,
    win: [0.28, 0.4],
  }),
  twist(49, { stars: 6, ice: 4, locked: 2, fill: 32, shape: 'ring', pool: ALL, win: [0.4, 0.52] }),
  twist(50, {
    stars: 8,
    ice: 8,
    locked: 4,
    fill: 44,
    shape: 'corners',
    pool: ALL,
    win: [0.2, 0.32],
  }),
];

/** Most levels after 10 share these limits. */
function twist(id: number, plan: Omit<Plan, 'id' | 'slack' | 'solve'>): Plan {
  // Later levels take more moves.
  return { id, slack: 4, solve: [id <= 20 ? 7 : id <= 35 ? 8 : 9, 24], ...plan };
}

/** A left-right mirrored start, built from small shapes so it looks designed and not random. */
function makeBoard(r: () => number, plan: Plan): string[] {
  const { fill, stars, ice = 0, locked = 0, shape } = plan;
  const grid = shape
    ? SHAPES[shape].map((l) => [...l])
    : Array.from({ length: SIZE }, () => Array<string>(SIZE).fill('.'));
  const bits = EASY.filter((id) => PIECES[id].cols <= 3);
  let filled = 0;
  for (let tries = 0; filled < fill && tries < 60; tries++) {
    const p = PIECES[bits[Math.floor(r() * bits.length)]!];
    const row = Math.floor(r() * (SIZE + 1 - p.rows)),
      col = Math.floor(r() * (SIZE / 2 + 1 - p.cols));
    if (p.cells.some((c) => grid[row + c.row]![col + c.col] !== '.')) continue;
    for (const c of p.cells) {
      grid[row + c.row]![col + c.col] = '#';
      grid[row + c.row]![SIZE - 1 - col - c.col] = '#';
      filled += 2;
    }
  }
  const spots = grid.flatMap((line, row) =>
    line.flatMap((ch, col) => (ch === '#' && col < SIZE / 2 ? [[row, col] as const] : [])),
  );
  const rows = new Set<number>();
  for (let left = stars; left > 0 && spots.length;) {
    const [row, col] = spots.splice(Math.floor(r() * spots.length), 1)[0]!;
    if (rows.has(row)) continue;
    rows.add(row);
    grid[row]![col] = '*';
    left--;
    if (left > 0) {
      grid[row]![SIZE - 1 - col] = '*';
      left--;
    }
  }
  // Ice and locks go on blocks that have no star.
  const plain = spots.filter(([row, col]) => grid[row]![col] === '#');
  for (const [ch, wanted] of [
    ['~', ice],
    ['@', locked],
  ] as const) {
    for (let n = 0; n < wanted && plain.length; n += 2) {
      const [row, col] = plain.splice(Math.floor(r() * plain.length), 1)[0]!;
      grid[row]![col] = ch;
      grid[row]![SIZE - 1 - col] = ch;
    }
  }
  return grid.map((l) => l.join(''));
}

const full = (b: string[]) =>
  b.some((l) => !l.includes('.')) || [...b[0]!].some((_, c) => b.every((l) => l[c] !== '.'));

function find(plan: Plan): { level: Level; win: number; moves: Move[] } {
  for (let seed = plan.id * 100_000; ; seed++) {
    const r = rng(seed);
    const board = plan.board ?? makeBoard(r, plan);
    const has = (ch: string) => board.join('').split(ch).length - 1;
    if (full(board) || has('*') !== plan.stars) continue;
    if (!plan.board && (has('~') !== (plan.ice ?? 0) || has('@') !== (plan.locked ?? 0))) continue;
    const pieces = Array.from(
      { length: plan.solve[1] + plan.slack },
      () => plan.pool[Math.floor(r() * plan.pool.length)]!,
    );
    const base = { id: plan.id, board, pieces, threeStars: 0, twoStars: 0 };
    const quick = solve(base, 60);
    if (!quick) continue;
    // A wider search nearly always finds a shorter win, but not every time.
    const wide = solve(base, 600);
    const moves = wide && wide.length < quick.length ? wide : quick;
    const best = moves.length;
    if (best < plan.solve[0] || best > plan.solve[1]) continue;
    const level: Level = {
      ...base,
      pieces: pieces.slice(0, best + plan.slack),
      threeStars: best + 1,
      twoStars: best + 3,
    };
    const win = casualWinRate(level, r, 60);
    if (win < plan.win[0] - 0.05 || win > plan.win[1] + 0.05) continue;
    const sure = casualWinRate(level, r, 600);
    if (sure < plan.win[0] || sure > plan.win[1]) continue;
    return { level, win: sure, moves };
  }
}

const only = process.argv.slice(2).map(Number);
for (const plan of PLANS) {
  if (only.length && !only.includes(plan.id)) continue;
  const { level, win, moves } = find(plan);
  console.error(
    `level ${level.id}: best ${moves.length} moves of ${level.pieces.length}, casual win rate ${(win * 100).toFixed(0)}%`,
  );
  // The moves go in __tests__/solutions.ts, as proof that the level can be won.
  console.log(JSON.stringify({ level, moves: moves.map((m) => [m.slot, m.row, m.col]) }));
}
