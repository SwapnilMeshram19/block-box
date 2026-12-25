import { SIZE, TRAY_SIZE } from './game';

/** Sizes in screen points. All places are measured from the top left of the play area. */
export interface Layout {
  /** Distance from one cell to the next, and the size of a cell without its gap. */
  pitch: number;
  cell: number;
  inset: number;
  boardX: number;
  boardY: number;
  boardSize: number;
  trayX: number;
  trayY: number;
  trayWidth: number;
  trayHeight: number;
  slotWidth: number;
}

const INSET = 6;
const SPACE = 14;
const MIN_TRAY = 120;

export function makeLayout(width: number, height: number): Layout {
  const widest = Math.min(width - 32, 520, height - SPACE * 2 - MIN_TRAY);
  const pitch = Math.max(20, Math.floor((widest - INSET * 2) / SIZE));
  const gap = 3;
  const boardSize = pitch * SIZE - gap + INSET * 2;
  const boardX = Math.round((width - boardSize) / 2);
  const trayY = boardSize + SPACE;
  return {
    pitch,
    cell: pitch - gap,
    inset: INSET,
    boardX,
    boardY: 0,
    boardSize,
    trayX: boardX,
    trayY,
    trayWidth: boardSize,
    trayHeight: Math.max(MIN_TRAY, Math.min(176, height - trayY - SPACE)),
    slotWidth: boardSize / TRAY_SIZE,
  };
}
