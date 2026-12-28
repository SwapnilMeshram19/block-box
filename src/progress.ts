/** What the player has done, saved on the phone. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import type { GameState } from '@/games/block-fit/game';

export interface LevelResult {
  stars: 1 | 2 | 3;
  score: number;
}

export interface Progress {
  blockFit: Record<number, LevelResult>;
  /** Best score in endless mode, and the game that is still going. */
  endlessBest: number;
  endlessGame: GameState | null;
  vibration: boolean;
}

/** v2 is for the 10 by 10 levels. Results from the first 8 by 8 levels do not count for them. */
const KEY = 'block-box/progress/v2';
let progress: Progress = {
  blockFit: {},
  endlessBest: 0,
  endlessGame: null,
  vibration: true,
};
const listeners = new Set<() => void>();

function change(next: Progress) {
  progress = next;
  listeners.forEach((l) => l());
}

export async function loadProgress(): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) change({ ...progress, ...(JSON.parse(saved) as Partial<Progress>) });
  } catch (error) {
    console.warn('Could not read saved progress', error);
  }
}

function save(next: Progress) {
  change(next);
  AsyncStorage.setItem(KEY, JSON.stringify(next)).catch((error: unknown) =>
    console.warn('Could not save progress', error),
  );
}

/** The first level that is not won yet, or the last level when all are won. */
export function currentLevel(results: Progress['blockFit'], count: number): number {
  for (let id = 1; id <= count; id++) if (!results[id]) return id;
  return count;
}

export const getProgress = () => progress;

export function useProgress(): Progress {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getProgress,
    getProgress,
  );
}

export const setVibration = (vibration: boolean) => save({ ...progress, vibration });

/** Saves an endless game after each move, so that it is still there after a break. */
export function saveEndless(game: GameState) {
  save({
    ...progress,
    endlessBest: Math.max(progress.endlessBest, game.score),
    endlessGame: game.status === 'playing' ? game : null,
  });
}

/** Forgets the endless game that is still going. The best score stays. */
export const dropEndlessGame = () => save({ ...progress, endlessGame: null });

/** Keeps the best stars and the best score of all tries. */
export function saveBlockFitWin(level: number, result: LevelResult) {
  const old = progress.blockFit[level];
  const best: LevelResult = old
    ? {
        stars: Math.max(old.stars, result.stars) as LevelResult['stars'],
        score: Math.max(old.score, result.score),
      }
    : result;
  save({ ...progress, blockFit: { ...progress.blockFit, [level]: best } });
}
