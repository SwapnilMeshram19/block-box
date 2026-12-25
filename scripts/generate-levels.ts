/**
 * Makes candidate Block fit levels and keeps the ones that can be won and are the right difficulty.
 * Usage: npm run levels:make            (prints levels as code; does not change any file)
 */
import { PIECE_IDS, PIECES, type PieceId } from '../src/games/block-fit/pieces';
import { type Level } from '../src/games/block-fit/game';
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

interface Plan {
  id: number;
  stars: number;
  fill: number;
  pool: PieceId[];
  slack: number;
  win: [number, number];
  solve: [number, number];
  board?: string[];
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
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '##*..###',
      '###..*##',
    ],
  },
  {
    id: 2,
    stars: 3,
    fill: 0,
    pool: EASY,
    slack: 5,
    win: [0.95, 1],
    solve: [3, 5],
    board: [
      '........',
      '........',
      '...##...',
      '...##...',
      '...##...',
      '...*#...',
      '#..*#..#',
      '##.#*.##',
    ],
  },
  {
    id: 3,
    stars: 4,
    fill: 0,
    pool: EASY,
    slack: 5,
    win: [0.88, 0.97],
    solve: [5, 9],
    board: [
      '........',
      '...##...',
      '..#*....',
      '........',
      '....##..',
      '...*#...',
      '##....##',
      '#.*..*##',
    ],
  },
  { id: 4, stars: 4, fill: 18, pool: EASY, slack: 5, win: [0.85, 0.93], solve: [5, 10] },
  { id: 5, stars: 5, fill: 20, pool: MEDIUM, slack: 5, win: [0.75, 0.85], solve: [6, 12] },
  { id: 6, stars: 4, fill: 16, pool: MEDIUM, slack: 5, win: [0.8, 0.9], solve: [6, 12] },
  { id: 7, stars: 6, fill: 22, pool: MEDIUM, slack: 5, win: [0.65, 0.75], solve: [7, 14] },
  { id: 8, stars: 6, fill: 24, pool: MEDIUM, slack: 4, win: [0.55, 0.65], solve: [7, 14] },
  { id: 9, stars: 5, fill: 20, pool: ALL, slack: 5, win: [0.65, 0.75], solve: [7, 14] },
  { id: 10, stars: 8, fill: 26, pool: ALL, slack: 4, win: [0.4, 0.52], solve: [9, 16] },
];

/** A left-right mirrored start, built from small shapes so it looks designed and not random. */
function makeBoard(r: () => number, fill: number, stars: number): string[] {
  const grid = Array.from({ length: 8 }, () => Array<string>(8).fill('.'));
  const bits = EASY.filter((id) => PIECES[id].cols <= 3);
  let filled = 0;
  for (let tries = 0; filled < fill && tries < 60; tries++) {
    const p = PIECES[bits[Math.floor(r() * bits.length)]!];
    const row = Math.floor(r() * (9 - p.rows)),
      col = Math.floor(r() * (5 - p.cols));
    if (p.cells.some((c) => grid[row + c.row]![col + c.col] !== '.')) continue;
    for (const c of p.cells) {
      grid[row + c.row]![col + c.col] = '#';
      grid[row + c.row]![7 - col - c.col] = '#';
      filled += 2;
    }
  }
  const spots = grid.flatMap((line, row) =>
    line.flatMap((ch, col) => (ch === '#' && col < 4 ? [[row, col] as const] : [])),
  );
  const rows = new Set<number>();
  for (let left = stars; left > 0 && spots.length;) {
    const [row, col] = spots.splice(Math.floor(r() * spots.length), 1)[0]!;
    if (rows.has(row)) continue;
    rows.add(row);
    grid[row]![col] = '*';
    left--;
    if (left > 0) {
      grid[row]![7 - col] = '*';
      left--;
    }
  }
  return grid.map((l) => l.join(''));
}

const full = (b: string[]) =>
  b.some((l) => !l.includes('.')) || [...b[0]!].some((_, c) => b.every((l) => l[c] !== '.'));

function find(plan: Plan): { level: Level; win: number; best: number } {
  for (let seed = plan.id * 100_000; ; seed++) {
    const r = rng(seed);
    const board = plan.board ?? makeBoard(r, plan.fill, plan.stars);
    if (full(board) || (board.join('').match(/\*/g) ?? []).length !== plan.stars) continue;
    const pieces = Array.from(
      { length: plan.solve[1] + plan.slack },
      () => plan.pool[Math.floor(r() * plan.pool.length)]!,
    );
    const base = { id: plan.id, board, pieces, threeStars: 0, twoStars: 0 };
    const quick = solve(base, 60);
    if (!quick) continue;
    const best = solve(base, 600)!.length;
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
    return { level, win: sure, best };
  }
}

const only = process.argv[2] ? Number(process.argv[2]) : null;
for (const plan of PLANS) {
  if (only && plan.id !== only) continue;
  const { level, win, best } = find(plan);
  console.error(
    `level ${level.id}: best ${best} moves of ${level.pieces.length}, casual win rate ${(win * 100).toFixed(0)}%`,
  );
  console.log(`${JSON.stringify(level)},`);
}
