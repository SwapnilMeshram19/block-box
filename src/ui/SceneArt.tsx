/** A scene drawn as shapes, for the home screen, level tiles and dialogs. Boards use Skia instead. */
import { useId, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';

import type { Scene } from './scenes';

interface Props {
  scene: Scene;
  width: number;
  height: number;
  /** SVG path to show the scene through. Without it the scene fills the whole box. */
  window?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/** Tall boxes get flatter hills, so the mountains do not stretch into spikes. */
function placeY(y: number, width: number, height: number) {
  if (height <= width || y <= 0 || y >= 1) return y * height;
  return (0.62 + (y - 0.62) * 0.55) * height;
}

export function SceneArt({ scene, width, height, window, style, children }: Props) {
  // Ids are shared by the whole page in a browser, so each picture needs its own.
  const id = useId().replace(/\W/g, '');
  const { sky, sun, layers } = scene;
  return (
    <Svg width={width} height={height} style={style}>
      <Defs>
        <LinearGradient id={`sky${id}`} x1="0" y1="0" x2="0" y2="1">
          {sky.map((s) => (
            <Stop key={s.at} offset={s.at} stopColor={s.color} />
          ))}
        </LinearGradient>
        {window !== undefined && (
          <ClipPath id={`window${id}`}>
            <Path d={window} />
          </ClipPath>
        )}
      </Defs>
      <G clipPath={window === undefined ? undefined : `url(#window${id})`}>
        <Rect width={width} height={height} fill={`url(#sky${id})`} />
        <Circle
          cx={sun.x * width}
          cy={placeY(sun.y, width, height)}
          r={sun.r * Math.min(width, height) * (height > width ? 1.3 : 1)}
          fill={sun.color}
        />
        {layers.map((l, i) => (
          <Polygon
            key={i}
            points={l.points.map(([x, y]) => `${x * width},${placeY(y, width, height)}`).join(' ')}
            fill={l.color}
          />
        ))}
      </G>
      {children}
    </Svg>
  );
}
