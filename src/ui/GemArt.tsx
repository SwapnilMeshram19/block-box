/** Gems drawn as SVG, for the home screen, level tiles and dialogs. Boards use Skia instead. */
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Cell } from '@/games/block-fit/pieces';
import { cellsPath, FACES, facetPaths } from '@/games/block-fit/shapes';
import { facets, gems } from './theme';

export interface Gem extends Cell {
  /** Place in the list of gem colours. */
  gem: number;
}

interface Props {
  cells: readonly Gem[];
  pitch: number;
  size: number;
  inset?: number;
  width: number;
  height: number;
  style?: StyleProp<ViewStyle>;
  /** Drawn under the gems. */
  children?: ReactNode;
}

export function GemArt({ cells, pitch, size, inset = 0, width, height, style, children }: Props) {
  const faces = facetPaths(cells, pitch, size, inset);
  return (
    <Svg width={width} height={height} style={style}>
      {children}
      {gems.map((color, n) => (
        <Path
          key={color}
          d={cellsPath(
            cells.filter((c) => c.gem === n),
            pitch,
            size,
            inset,
          )}
          fill={color}
        />
      ))}
      {FACES.map((name) => (
        <Path key={name} d={faces[name]} fill={facets[name]} />
      ))}
    </Svg>
  );
}
