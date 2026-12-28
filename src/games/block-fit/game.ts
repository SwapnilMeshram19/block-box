/**
 * Block fit rules. Plain functions with no React, so tests and the level checker run the same code
 * as the app.
 *
 * The player gets three pieces at a time from a fixed list. A full row or column clears. A star is
 * collected when its line clears. Every try of a level gives the same pieces.
 *
 * Ice needs two clears: the first one breaks the ice, and leaves a normal block. A locked block
 * never clears, but it counts as filled in its line. Some boards have holes, so their lines are
 * shorter. A level is won when all stars are collected and all ice is broken.
 */
import { GEM_COUNT, gemOf, PIECES, type Cell, type PieceId } from './pieces';

export const SIZE = 10;
export const TRAY_SIZE = 3;

export type CellState = 'empty' | 'block' | 'star' | 'ice' | 'locked' | 'hole';
export type Board = readonly CellState[];

export interface Level {
  id: number;
  /** 10 lines of 10, with the characters in CELLS. */
  board: readonly string[];
  /** Every piece the player gets, in order. Its length is the number of moves. */
  pieces: readonly PieceId[];
  /** Finish within this many moves for three stars, and for two stars. */
  threeStars: number;
  twoStars: number;
}

export type Status = 'playing' | 'won' | 'noSpace' | 'noMoves';

export interface GameState {
  /** Null in endless mode, which has no goals and no move limit. */
  level: Level | null;
  board: Board;
  /** Block colour of each cell. It means nothing where the cell is empty. */
  gems: readonly number[];
  tray: readonly (PieceId | null)[];
  /** Index in level.pieces of the next piece that has not reached the tray. */
  next: number;
  movesUsed: number;
  starsTotal: number;
  starsLeft: number;
  iceTotal: number;
  iceLeft: number;
  score: number;
  /** Moves in a row that cleared a line. */
  combo: number;
  bestCombo: number;
  status: Status;
}

export interface Move {
  slot: number;
  row: number;
  col: number;
}

export const indexOf = (row: number, col: number) => row * SIZE + col;

const CELLS: Record<string, CellState> = {
  '.': 'empty',
  '#': 'block',
  '*': 'star',
  '~': 'ice',
  '@': 'locked',
  _: 'hole',
};

export function parseBoard(lines: readonly string[]): Board {
  if (lines.length !== SIZE || lines.some((l) => l.length !== SIZE)) {
    throw new Error(`A board needs ${SIZE} lines of ${SIZE} cells.`);
  }
  return [...lines.join('')].map((ch) => {
    const cell = CELLS[ch];
    if (!cell) throw new Error(`Unknown board cell "${ch}".`);
    return cell;
  });
}

/** Colours for the blocks that a level starts with: small groups, the same on both sides. */
const startGems = Array.from({ length: SIZE * SIZE }, (_, i) => {
  const col = i % SIZE;
  const side = Math.min(col, SIZE - 1 - col);
  return (Math.floor(i / SIZE / 2) * 3 + Math.floor(side / 2)) % GEM_COUNT;
});

const count = (board: Board, kind: CellState) => board.filter((c) => c === kind).length;

export function canPlace(board: Board, piece: PieceId, row: number, col: number): boolean {
  const p = PIECES[piece];
  if (row < 0 || col < 0 || row + p.rows > SIZE || col + p.cols > SIZE) return false;
  return p.cells.every((c) => board[indexOf(row + c.row, col + c.col)] === 'empty');
}

export function fitsAnywhere(board: Board, piece: PieceId): boolean {
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) if (canPlace(board, piece, row, col)) return true;
  }
  return false;
}

export interface Lines {
  rows: number[];
  cols: number[];
}

/** Full lines that the new piece is part of. A line of only holes and locks is always full. */
function fullLines(board: Board, piece: PieceId, row: number, col: number): Lines {
  const all = Array.from({ length: SIZE }, (_, i) => i);
  const { cells } = PIECES[piece];
  return {
    rows: all.filter(
      (r) =>
        cells.some((c) => row + c.row === r) && all.every((c) => board[indexOf(r, c)] !== 'empty'),
    ),
    cols: all.filter(
      (c) =>
        cells.some((p) => col + p.col === c) && all.every((r) => board[indexOf(r, c)] !== 'empty'),
    ),
  };
}

function withPiece(board: Board, piece: PieceId, row: number, col: number): CellState[] {
  const next = [...board];
  for (const c of PIECES[piece].cells) next[indexOf(row + c.row, col + c.col)] = 'block';
  return next;
}

/** Lines that would clear if the piece were dropped here. Used to light them up while dragging. */
export function linesFrom(board: Board, piece: PieceId, row: number, col: number): Lines {
  if (!canPlace(board, piece, row, col)) return { rows: [], cols: [] };
  return fullLines(withPiece(board, piece, row, col), piece, row, col);
}

export function lineCells({ rows, cols }: Lines): Cell[] {
  const out: Cell[] = [];
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      if (rows.includes(row) || cols.includes(col)) out.push({ row, col });
    }
  }
  return out;
}

export function startLevel(level: Level): GameState {
  const board = parseBoard(level.board);
  const stars = count(board, 'star');
  const ice = count(board, 'ice');
  return {
    level,
    board,
    gems: startGems,
    tray: Array.from({ length: TRAY_SIZE }, (_, i) => level.pieces[i] ?? null),
    next: Math.min(TRAY_SIZE, level.pieces.length),
    movesUsed: 0,
    starsTotal: stars,
    starsLeft: stars,
    iceTotal: ice,
    iceLeft: ice,
    score: 0,
    combo: 0,
    bestCombo: 0,
    status: 'playing',
  };
}

export interface MoveResult {
  state: GameState;
  /** Cells that this move emptied, and cells where it broke the ice. For the animation. */
  cleared: Cell[];
  broken: Cell[];
}

/** Deals the next three pieces of an endless game. */
export type Deal = (board: Board) => PieceId[];

export function startEndless(deal: Deal): GameState {
  const board: Board = Array<CellState>(SIZE * SIZE).fill('empty');
  return {
    level: null,
    board,
    gems: startGems,
    tray: deal(board),
    next: TRAY_SIZE,
    movesUsed: 0,
    starsTotal: 0,
    starsLeft: 0,
    iceTotal: 0,
    iceLeft: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    status: 'playing',
  };
}

/** Plays one move. Returns null if the move is not allowed. An endless game needs `deal`. */
export function play(state: GameState, move: Move, deal?: Deal): MoveResult | null {
  const piece = state.tray[move.slot];
  if (state.status !== 'playing' || !piece) return null;
  if (!canPlace(state.board, piece, move.row, move.col)) return null;

  const board = withPiece(state.board, piece, move.row, move.col);
  const lines = fullLines(board, piece, move.row, move.col);
  const cleared: Cell[] = [];
  const broken: Cell[] = [];
  for (const c of lineCells(lines)) {
    const at = indexOf(c.row, c.col);
    const kind = board[at];
    if (kind === 'ice') {
      board[at] = 'block';
      broken.push(c);
    } else if (kind === 'block' || kind === 'star') {
      board[at] = 'empty';
      cleared.push(c);
    }
  }

  const gems = [...state.gems];
  for (const c of PIECES[piece].cells) {
    gems[indexOf(move.row + c.row, move.col + c.col)] = gemOf(piece);
  }

  let tray = state.tray.map((p, i) => (i === move.slot ? null : p));
  let next = state.next;
  if (tray.every((p) => p === null)) {
    const { level } = state;
    if (level) {
      tray = Array.from({ length: TRAY_SIZE }, (_, i) => level.pieces[next + i] ?? null);
      next = Math.min(next + TRAY_SIZE, level.pieces.length);
    } else if (deal) {
      tray = deal(board);
      next += TRAY_SIZE;
    }
  }

  const lineCount = lines.rows.length + lines.cols.length;
  const combo = lineCount > 0 ? state.combo + 1 : 0;
  const starsLeft = count(board, 'star');
  const iceLeft = count(board, 'ice');
  const left = tray.filter((p) => p !== null);

  let status: Status = 'playing';
  if (state.level && starsLeft === 0 && iceLeft === 0) status = 'won';
  else if (left.length === 0) status = 'noMoves';
  else if (!left.some((p) => fitsAnywhere(board, p))) status = 'noSpace';

  return {
    cleared,
    broken,
    state: {
      ...state,
      board,
      gems,
      tray,
      next,
      movesUsed: state.movesUsed + 1,
      starsLeft,
      iceLeft,
      score:
        state.score +
        PIECES[piece].cells.length * 10 +
        100 * lineCount * lineCount * Math.max(1, combo),
      combo,
      bestCombo: Math.max(state.bestCombo, combo),
      status,
    },
  };
}

/** Null in endless mode. */
export const movesLeft = (state: GameState) =>
  state.level ? state.level.pieces.length - state.movesUsed : null;

/** One to three stars for a win, by how few moves it took. */
export function rating(level: Level, movesUsed: number): 1 | 2 | 3 {
  if (movesUsed <= level.threeStars) return 3;
  return movesUsed <= level.twoStars ? 2 : 1;
}
