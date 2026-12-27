/** Picks the pieces for endless mode. */
import { fitsAnywhere, TRAY_SIZE, type Board } from './game';
import { PIECE_IDS, type PieceId } from './pieces';

/** How often a piece comes up, compared with 4 for all others. Hard or dull pieces are rarer. */
const WEIGHTS: Partial<Record<PieceId, number>> = { one: 1, h5: 2, v5: 2, sq3: 2 };
const BAG = PIECE_IDS.flatMap((id) => Array<PieceId>(WEIGHTS[id] ?? 4).fill(id));
const TRIES = 12;

/**
 * Three pieces that all fit the board as it is, if a few tries can find them. Otherwise the set
 * with the most pieces that fit. So a game ends because of the player's moves, not a bad deal.
 */
export function dealPieces(board: Board, random: () => number = Math.random): PieceId[] {
  let best: PieceId[] = [];
  let bestFit = -1;
  for (let n = 0; n < TRIES && bestFit < TRAY_SIZE; n++) {
    const set = Array.from({ length: TRAY_SIZE }, () => BAG[Math.floor(random() * BAG.length)]!);
    const fit = set.filter((id) => fitsAnywhere(board, id)).length;
    if (fit > bestFit) [best, bestFit] = [set, fit];
  }
  // One single block always fits, because a full line clears.
  if (bestFit === 0) best[0] = 'one';
  return best;
}
