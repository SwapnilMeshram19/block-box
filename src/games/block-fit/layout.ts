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

const INSET = 5;
const GAP = 2;
/** Space beside the board. Small, so that the board is as big as the screen allows. */
const SIDE = 6;
const MIN_TRAY = 120;
/** Space kept free under the pieces, away from the edge of the phone. */
const BOTTOM = 16;

export function makeLayout(width: number, height: number): Layout {
  const widest = Math.min(width - SIDE * 2, 600, height - MIN_TRAY - BOTTOM);
  const pitch = Math.max(20, Math.floor((widest - INSET * 2 + GAP) / SIZE));
  const boardSize = pitch * SIZE - GAP + INSET * 2;
  // Tall enough for a piece of five cells at tray size.
  const trayHeight = Math.max(MIN_TRAY, Math.min(pitch * 3.8, height - boardSize - BOTTOM));
  // Tall phones have space left over. Share it out, so nothing sits squeezed at the top.
  const spare = Math.max(0, height - boardSize - trayHeight - BOTTOM);
  const boardY = Math.round(Math.min(spare * 0.3, 48));
  const trayWidth = Math.min(width, boardSize + SIDE * 2);
  return {
    pitch,
    cell: pitch - GAP,
    inset: INSET,
    boardX: Math.round((width - boardSize) / 2),
    boardY,
    boardSize,
    trayX: Math.round((width - trayWidth) / 2),
    trayY: Math.round(boardY + boardSize + Math.min(spare * 0.3, 40)),
    trayWidth,
    trayHeight,
    slotWidth: trayWidth / TRAY_SIZE,
  };
}
