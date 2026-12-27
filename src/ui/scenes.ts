import type { ImageSourcePropType } from 'react-native';

export interface Scene {
  name: string;
  /** Square and tall pictures, for tiles and full-screen backgrounds. */
  board: ImageSourcePropType;
  tall: ImageSourcePropType;
  /** The same scene as shapes, for the blocks. All places go from 0 to 1. */
  sky: readonly { at: number; color: string }[];
  sun: { x: number; y: number; r: number; color: string };
  layers: readonly { color: string; points: readonly (readonly [number, number])[] }[];
}

export const MOUNTAIN_DAWN: Scene = {
  name: 'Mountain dawn',
  board: require('../../assets/scenes/mountain.png'),
  tall: require('../../assets/scenes/mountain-tall.png'),
  sky: [
    { at: 0, color: '#4F74C4' },
    { at: 0.35, color: '#93A9DC' },
    { at: 0.6, color: '#F6BFA6' },
    { at: 1, color: '#FFE2B8' },
  ],
  sun: { x: 0.32, y: 0.38, r: 0.13, color: '#FFF6DC' },
  layers: [
    {
      color: '#A99FCE',
      points: [
        [0, 0.62],
        [0.18, 0.42],
        [0.34, 0.58],
        [0.55, 0.32],
        [0.78, 0.6],
        [1, 0.44],
        [1, 1],
        [0, 1],
      ],
    },
    {
      color: '#7078BD',
      points: [
        [0, 0.74],
        [0.25, 0.56],
        [0.45, 0.74],
        [0.7, 0.5],
        [1, 0.72],
        [1, 1],
        [0, 1],
      ],
    },
    {
      color: '#465099',
      points: [
        [0, 0.9],
        [0.2, 0.74],
        [0.5, 0.9],
        [0.82, 0.7],
        [1, 0.84],
        [1, 1],
        [0, 1],
      ],
    },
  ],
};
