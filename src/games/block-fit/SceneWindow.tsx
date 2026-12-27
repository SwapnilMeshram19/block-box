import { useId } from 'react';
import {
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

import type { Scene } from '@/ui/scenes';

interface Props {
  scene: Scene;
  /** The scene shows only inside this path. */
  path: string;
  /** Size of the whole scene, and where its top left corner is. */
  size: number;
  x?: number;
  y?: number;
}

/** The scene, seen through a path. Use it inside an Svg. */
export function SceneWindow({ scene, path, size, x = 0, y = 0 }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { sun } = scene;
  return (
    <>
      <Defs>
        <ClipPath id={`clip${id}`}>
          <Path d={path} />
        </ClipPath>
        <LinearGradient
          id={`sky${id}`}
          x1={0}
          y1={y}
          x2={0}
          y2={y + size}
          gradientUnits="userSpaceOnUse"
        >
          {scene.sky.map((s) => (
            <Stop key={s.at} offset={s.at} stopColor={s.color} />
          ))}
        </LinearGradient>
      </Defs>
      <G clipPath={`url(#clip${id})`}>
        <Rect x={x} y={y} width={size} height={size} fill={`url(#sky${id})`} />
        <Circle cx={x + sun.x * size} cy={y + sun.y * size} r={sun.r * size} fill={sun.color} />
        {scene.layers.map((layer) => (
          <Polygon
            key={layer.color}
            points={layer.points.map(([px, py]) => `${x + px * size},${y + py * size}`).join(' ')}
            fill={layer.color}
          />
        ))}
      </G>
    </>
  );
}
