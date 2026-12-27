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
    { at: 0, color: '#3A4BB0' },
    { at: 0.22, color: '#7A4DB8' },
    { at: 0.42, color: '#D1568F' },
    { at: 0.62, color: '#FA8664' },
    { at: 1, color: '#FFC27A' },
  ],
  sun: { x: 0.32, y: 0.38, r: 0.13, color: '#FFE3A3' },
  layers: [
    {
      color: '#C4508F',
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
      color: '#8A45B0',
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
      color: '#4B3FA6',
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
