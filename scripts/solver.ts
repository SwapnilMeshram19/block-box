/**
 * Finds a way to win a Block fit level, and estimates how hard it is.
 * The board is four numbers with three rows of ten bits in each, which makes the search fast.
 */
import { PIECES, type PieceId } from '../src/games/block-fit/pieces';
import {
  parseBoard,
  SIZE,
  type CellState,
  type Level,
  type Move,
} from '../src/games/block-fit/game';

type Bits = [number, number, number, number];
const ROWS_EACH = 3;
const WORDS = [0, 1, 2, 3] as const;
const ROW = (1 << SIZE) - 1;
/** Cells that have a neighbour to the right, and cells that have one below in the same number. */
const RIGHT = [0, 1, 2].reduce((m, r) => m | ((ROW >> 1) << (r * SIZE)), 0);
const DOWN = (1 << (2 * SIZE)) - 1;

const setBit = (b: Bits, row: number, col: number) => {
  b[(row / ROWS_EACH) | 0]! |= 1 << ((row % ROWS_EACH) * SIZE + col);
};

const LINES: Bits[] = [];
for (let k = 0; k < 2 * SIZE; k++) {
  const line: Bits = [0, 0, 0, 0];
  for (let j = 0; j < SIZE; j++) setBit(line, k < SIZE ? k : j, k < SIZE ? j : k - SIZE);
  LINES.push(line);
}

interface Spot {
  row: number;
  col: number;
  bits: Bits;
  /** Only these lines can become full with the piece here. */
  lines: Bits[];
}
const SPOTS = new Map<PieceId, Spot[]>();
for (const p of Object.values(PIECES)) {
  const list: Spot[] = [];
  for (let row = 0; row + p.rows <= SIZE; row++)
    for (let col = 0; col + p.cols <= SIZE; col++) {
      const bits: Bits = [0, 0, 0, 0];
      for (const c of p.cells) setBit(bits, row + c.row, col + c.col);
      list.push({ row, col, bits, lines: LINES.filter((l) => WORDS.some((w) => l[w] & bits[w])) });
    }
  SPOTS.set(p.id, list);
}

function pop(n: number) {
  n = n - ((n >>> 1) & 0x55555555);
  n = (n & 0x33333333) + ((n >>> 2) & 0x33333333);
  return (((n + (n >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

interface Node {
  filled: Bits;
  stars: Bits;
  /** Ice that is not broken yet. It also counts as filled. */
  ice: Bits;
  used: number;
  at: number;
  parent: Node | null;
  move: Move | null;
  cost: number;
}

const empties = (f: Bits, l: Bits) =>
  SIZE - pop(f[0] & l[0]) - pop(f[1] & l[1]) - pop(f[2] & l[2]) - pop(f[3] & l[3]);

/** Lower is better: few empties left in each goal's nearest line, then an open board. */
function cost(f: Bits, stars: Bits, ice: Bits) {
  let goals = 0;
  let near = 0;
  // Rough edges between empty and filled cells make a board hard to use.
  let edges = 0;
  let filled = 0;
  for (const w of WORDS) {
    for (let left = stars[w] | ice[w]; left; left &= left - 1) {
      const at = 31 - Math.clz32(left & -left);
      goals++;
      near += Math.min(
        empties(f, LINES[w * ROWS_EACH + ((at / SIZE) | 0)]!),
        empties(f, LINES[SIZE + (at % SIZE)]!),
      );
    }
    const b = f[w];
    filled += pop(b);
    edges += pop((b ^ (b >> 1)) & RIGHT);
    // The last number holds only one row.
    if (w < 3) edges += pop((b ^ (b >> SIZE)) & DOWN) + pop(((b >> (2 * SIZE)) ^ f[w + 1]!) & ROW);
  }
  return 10 * goals + 2 * near + 0.35 * edges + 0.25 * filled;
}

function cells(level: Level, ...kinds: CellState[]): Bits {
  const bits: Bits = [0, 0, 0, 0];
  parseBoard(level.board).forEach((c, i) => {
    if (kinds.includes(c)) setBit(bits, (i / SIZE) | 0, i % SIZE);
  });
  return bits;
}

const root = (level: Level): Node => ({
  filled: cells(level, 'block', 'star', 'ice', 'locked', 'hole'),
  stars: cells(level, 'star'),
  ice: cells(level, 'ice'),
  used: 0,
  at: 0,
  parent: null,
  move: null,
  cost: 0,
});

/** Every board that one more move can make. `fixed` is locked blocks and holes: never cleared. */
function* children(n: Node, pieces: readonly PieceId[], fixed: Bits): Generator<Node> {
  const seen = new Set<PieceId>();
  const f = n.filled;
  for (let slot = 0; slot < 3; slot++) {
    const id = pieces[n.at + slot];
    if (!id || n.used & (1 << slot) || seen.has(id)) continue;
    seen.add(id);
    let used = n.used | (1 << slot);
    let at = n.at;
    if (used === (1 << Math.min(3, pieces.length - at)) - 1) {
      used = 0;
      at += 3;
    }
    for (const { row, col, bits: b, lines } of SPOTS.get(id)!) {
      if (f[0] & b[0] || f[1] & b[1] || f[2] & b[2] || f[3] & b[3]) continue;
      const filled: Bits = [f[0] | b[0], f[1] | b[1], f[2] | b[2], f[3] | b[3]];
      let { stars, ice } = n;
      let clear: Bits | null = null;
      for (const l of lines)
        if (
          (filled[0] & l[0]) === l[0] &&
          (filled[1] & l[1]) === l[1] &&
          (filled[2] & l[2]) === l[2] &&
          (filled[3] & l[3]) === l[3]
        ) {
          clear ??= [0, 0, 0, 0];
          for (const w of WORDS) clear[w] |= l[w];
        }
      if (clear) {
        const c = clear;
        for (const w of WORDS) filled[w] &= ~(c[w] & ~fixed[w] & ~n.ice[w]);
        stars = WORDS.map((w) => n.stars[w] & ~c[w]) as Bits;
        ice = WORDS.map((w) => n.ice[w] & ~c[w]) as Bits;
      }
      yield {
        filled,
        stars,
        ice,
        used,
        at,
        parent: n,
        move: { slot, row, col },
        cost: cost(filled, stars, ice),
      };
    }
  }
}

const won = (n: Node) => WORDS.every((w) => !n.stars[w] && !n.ice[w]);
const FIXED = ['locked', 'hole'] as const;

/** Shortest win the search finds, or null. A wider beam looks at more boards. */
export function solve(level: Level, beam = 1500): Move[] | null {
  const fixed = cells(level, ...FIXED);
  let layer = [root(level)];
  for (let depth = 0; depth < level.pieces.length; depth++) {
    const next = new Map<string, Node>();
    for (const n of layer)
      for (const k of children(n, level.pieces, fixed)) {
        if (won(k)) {
          const moves: Move[] = [];
          for (let m: Node | null = k; m?.move; m = m.parent) moves.unshift(m.move);
          return moves;
        }
        next.set(`${k.filled}|${k.stars}|${k.ice}|${k.used}`, k);
      }
    layer = [...next.values()].sort((a, b) => a.cost - b.cost).slice(0, beam);
  }
  return null;
}

/** Share of games won by a make-believe casual player: looks one move ahead and makes mistakes. */
export function casualWinRate(level: Level, random: () => number, games = 100, noise = 5): number {
  const fixed = cells(level, ...FIXED);
  let wins = 0;
  for (let g = 0; g < games; g++) {
    let n: Node | null = root(level);
    while (n) {
      let best: Node | null = null;
      let bestCost = Infinity;
      if (n.at < level.pieces.length)
        for (const k of children(n, level.pieces, fixed)) {
          const c = k.cost + noise * random();
          if (c < bestCost) {
            best = k;
            bestCost = c;
          }
        }
      if (best && won(best)) {
        wins++;
        break;
      }
      n = best;
    }
  }
  return wins / games;
}
