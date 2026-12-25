/**
 * Block fit rules. Plain functions with no React, so tests and the level checker run the same code
 * as the app.
 *
 * The player gets three pieces at a time from a fixed list. A full row or column clears. A star is
 * collected when its line clears. Every try of a level gives the same pieces.
 */
import { PIECES, type Cell, type PieceId } from './pieces';

export const SIZE = 8;
export const TRAY_SIZE = 3;

export type CellState = 'empty' | 'block' | 'star';
export type Board = readonly CellState[];

export interface Level {
  id: number;
  /** 8 lines of 8: '.' empty, '#' block, '*' block with a star. */
  board: readonly string[];
  /** Every piece the player gets, in order. Its length is the number of moves. */
  pieces: readonly PieceId[];
  /** Finish within this many moves for three stars, and for two stars. */
  threeStars: number;
  twoStars: number;
}

export type Status = 'playing' | 'won' | 'noSpace' | 'noMoves';

export interface GameState {
  level: Level;
  board: Board;
  tray: readonly (PieceId | null)[];
  /** Index in level.pieces of the next piece that has not reached the tray. */
  next: number;
  movesUsed: number;
  starsTotal: number;
  starsLeft: number;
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

export function parseBoard(lines: readonly string[]): Board {
  if (lines.length !== SIZE || lines.some((l) => l.length !== SIZE)) {
    throw new Error('A board needs 8 lines of 8 cells.');
  }
  return [...lines.join('')].map((ch) => {
    if (ch === '.') return 'empty';
    if (ch === '#') return 'block';
    if (ch === '*') return 'star';
    throw new Error(`Unknown board cell "${ch}".`);
  });
}

const countStars = (board: Board) => board.filter((c) => c === 'star').length;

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

function fullLines(board: Board): Lines {
  const all = Array.from({ length: SIZE }, (_, i) => i);
  return {
    rows: all.filter((r) => all.every((c) => board[indexOf(r, c)] !== 'empty')),
    cols: all.filter((c) => all.every((r) => board[indexOf(r, c)] !== 'empty')),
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
  return fullLines(withPiece(board, piece, row, col));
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
  const stars = countStars(board);
  return {
    level,
    board,
    tray: Array.from({ length: TRAY_SIZE }, (_, i) => level.pieces[i] ?? null),
    next: Math.min(TRAY_SIZE, level.pieces.length),
    movesUsed: 0,
    starsTotal: stars,
    starsLeft: stars,
    score: 0,
    combo: 0,
    bestCombo: 0,
    status: 'playing',
  };
}

export interface MoveResult {
  state: GameState;
  /** Cells that were cleared by this move, for the animation. */
  cleared: Cell[];
}

/** Plays one move. Returns null if the move is not allowed. */
export function play(state: GameState, move: Move): MoveResult | null {
  const piece = state.tray[move.slot];
  if (state.status !== 'playing' || !piece) return null;
  if (!canPlace(state.board, piece, move.row, move.col)) return null;

  const board = withPiece(state.board, piece, move.row, move.col);
  const lines = fullLines(board);
  const cleared = lineCells(lines);
  for (const c of cleared) board[indexOf(c.row, c.col)] = 'empty';

  let tray = state.tray.map((p, i) => (i === move.slot ? null : p));
  let next = state.next;
  if (tray.every((p) => p === null)) {
    tray = Array.from({ length: TRAY_SIZE }, (_, i) => state.level.pieces[next + i] ?? null);
    next = Math.min(next + TRAY_SIZE, state.level.pieces.length);
  }

  const lineCount = lines.rows.length + lines.cols.length;
  const combo = lineCount > 0 ? state.combo + 1 : 0;
  const starsLeft = countStars(board);
  const left = tray.filter((p) => p !== null);

  let status: Status = 'playing';
  if (starsLeft === 0) status = 'won';
  else if (left.length === 0) status = 'noMoves';
  else if (!left.some((p) => fitsAnywhere(board, p))) status = 'noSpace';

  return {
    cleared,
    state: {
      ...state,
      board,
      tray,
      next,
      movesUsed: state.movesUsed + 1,
      starsLeft,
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

export const movesLeft = (state: GameState) => state.level.pieces.length - state.movesUsed;

/** One to three stars for a win, by how few moves it took. */
export function rating(level: Level, movesUsed: number): 1 | 2 | 3 {
  if (movesUsed <= level.threeStars) return 3;
  return movesUsed <= level.twoStars ? 2 : 1;
}
