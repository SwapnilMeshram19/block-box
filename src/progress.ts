/** What the player has done, saved on the phone. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export interface LevelResult {
  stars: 1 | 2 | 3;
  score: number;
}

export interface Progress {
  blockFit: Record<number, LevelResult>;
  vibration: boolean;
}

const KEY = 'block-box/progress/v1';
let progress: Progress = { blockFit: {}, vibration: true };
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
