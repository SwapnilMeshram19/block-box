import type { ImageSourcePropType } from 'react-native';

export interface Scene {
  name: string;
  /** Square picture seen through the blocks. */
  board: ImageSourcePropType;
  /** Tall picture for full-screen backgrounds. */
  tall: ImageSourcePropType;
}

export const MOUNTAIN_DAWN: Scene = {
  name: 'Mountain dawn',
  board: require('../../assets/scenes/mountain.png'),
  tall: require('../../assets/scenes/mountain-tall.png'),
};
