/**
 * Finds a way to win a Block fit level, and estimates how hard it is.
 * The board is two 32-bit numbers (top half, bottom half), which makes the search fast.
 */
import { PIECES, type PieceId } from '../src/games/block-fit/pieces';
import { parseBoard, SIZE, type Level, type Move } from '../src/games/block-fit/game';

interface Spot {
  row: number;
  col: number;
  lo: number;
  hi: number;
  cells: number;
}

const bit = (i: number): [number, number] =>
  i < 32 ? [(1 << i) | 0, 0] : [0, (1 << (i - 32)) | 0];
const LINES: [number, number][] = [];
for (let k = 0; k < 2 * SIZE; k++) {
  let lo = 0,
    hi = 0;
  for (let j = 0; j < SIZE; j++) {
    const [l, h] = bit(k < SIZE ? k * SIZE + j : j * SIZE + (k - SIZE));
    lo |= l;
    hi |= h;
  }
  LINES.push([lo, hi]);
}
const SPOTS = new Map<PieceId, Spot[]>();
for (const p of Object.values(PIECES)) {
  const list: Spot[] = [];
  for (let row = 0; row + p.rows <= SIZE; row++)
    for (let col = 0; col + p.cols <= SIZE; col++) {
      let lo = 0,
        hi = 0;
      for (const c of p.cells) {
        const [l, h] = bit((row + c.row) * SIZE + col + c.col);
        lo |= l;
        hi |= h;
      }
      list.push({ row, col, lo, hi, cells: p.cells.length });
    }
  SPOTS.set(p.id, list);
}
function pop(n: number) {
  n = n - ((n >>> 1) & 0x55555555);
  n = (n & 0x33333333) + ((n >>> 2) & 0x33333333);
  return (((n + (n >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

interface Node {
  lo: number;
  hi: number;
  slo: number;
  shi: number;
  /** Ice that is not broken yet. Ice also counts as filled in lo and hi. */
  ilo: number;
  ihi: number;
  used: number;
  at: number;
  parent: Node | null;
  move: Move | null;
  cost: number;
}

/** Locked blocks and holes: always filled, never cleared. */
interface Fixed {
  lo: number;
  hi: number;
}

/** Lower is better: few empties left in each goal's nearest line, then an open board. */
function cost(lo: number, hi: number, slo: number, shi: number) {
  let c = 0;
  let stars = 0;
  for (let i = 0; i < 64; i++) {
    if (!(i < 32 ? slo & (1 << i) : shi & (1 << (i - 32)))) continue;
    stars++;
    const [rl, rh] = LINES[(i / SIZE) | 0]!;
    const [cl, ch] = LINES[SIZE + (i % SIZE)]!;
    c += 2 * Math.min(8 - pop(lo & rl) - pop(hi & rh), 8 - pop(lo & cl) - pop(hi & ch));
  }
  // Rough edges between empty and filled cells make a board hard to use.
  let edges = 0;
  for (let i = 0; i < 64; i++) {
    const f = (i < 32 ? lo >>> i : hi >>> (i - 32)) & 1;
    if (i % 8 < 7) {
      const j = i + 1;
      edges += f ^ ((j < 32 ? lo >>> j : hi >>> (j - 32)) & 1);
    }
    if (i < 56) {
      const j = i + 8;
      edges += f ^ ((j < 32 ? lo >>> j : hi >>> (j - 32)) & 1);
    }
  }
  return 10 * stars + c + 0.35 * edges + 0.25 * (pop(lo) + pop(hi));
}

function root(level: Level): Node {
  let lo = 0,
    hi = 0,
    slo = 0,
    shi = 0;
  let ilo = 0,
    ihi = 0;
  parseBoard(level.board).forEach((c, i) => {
    const [l, h] = bit(i);
    if (c !== 'empty') {
      lo |= l;
      hi |= h;
    }
    if (c === 'star') {
      slo |= l;
      shi |= h;
    }
    if (c === 'ice') {
      ilo |= l;
      ihi |= h;
    }
  });
  return { lo, hi, slo, shi, ilo, ihi, used: 0, at: 0, parent: null, move: null, cost: 0 };
}

function fixedCells(level: Level): Fixed {
  const fixed = { lo: 0, hi: 0 };
  parseBoard(level.board).forEach((c, i) => {
    if (c !== 'locked' && c !== 'hole') return;
    const [l, h] = bit(i);
    fixed.lo |= l;
    fixed.hi |= h;
  });
  return fixed;
}

function* children(n: Node, pieces: readonly PieceId[], fixed: Fixed): Generator<Node> {
  const seen = new Set<PieceId>();
  for (let slot = 0; slot < 3; slot++) {
    const id = pieces[n.at + slot];
    if (!id || n.used & (1 << slot) || seen.has(id)) continue;
    seen.add(id);
    for (const s of SPOTS.get(id)!) {
      if (n.lo & s.lo || n.hi & s.hi) continue;
      let lo = n.lo | s.lo,
        hi = n.hi | s.hi,
        cl = 0,
        ch = 0;
      for (const [l, h] of LINES)
        if ((lo & l) === l && (hi & h) === h && (s.lo & l || s.hi & h)) {
          cl |= l;
          ch |= h;
        }
      lo &= ~(cl & ~fixed.lo & ~n.ilo);
      hi &= ~(ch & ~fixed.hi & ~n.ihi);
      let used = n.used | (1 << slot),
        at = n.at;
      const inTray = Math.min(3, pieces.length - at);
      if (used === (1 << inTray) - 1) {
        used = 0;
        at += 3;
      }
      const slo = n.slo & ~cl,
        shi = n.shi & ~ch,
        ilo = n.ilo & ~cl,
        ihi = n.ihi & ~ch;
      yield {
        lo,
        hi,
        slo,
        shi,
        ilo,
        ihi,
        used,
        at,
        parent: n,
        move: { slot, row: s.row, col: s.col },
        cost: cost(lo, hi, slo | ilo, shi | ihi),
      };
    }
  }
}

const won = (n: Node) => !n.slo && !n.shi && !n.ilo && !n.ihi;

/** Shortest win the search finds, or null. A wider beam looks at more boards. */
export function solve(level: Level, beam = 1500): Move[] | null {
  const fixed = fixedCells(level);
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
        next.set(`${k.lo},${k.hi},${k.slo},${k.shi},${k.ilo},${k.ihi},${k.used}`, k);
      }
    layer = [...next.values()].sort((a, b) => a.cost - b.cost).slice(0, beam);
  }
  return null;
}

/** Share of games won by a make-believe casual player: looks one move ahead and makes mistakes. */
export function casualWinRate(level: Level, random: () => number, games = 100, noise = 5): number {
  const fixed = fixedCells(level);
  let wins = 0;
  for (let g = 0; g < games; g++) {
    let n: Node | null = root(level);
    while (n) {
      let best: Node | null = null,
        bestCost = Infinity;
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
