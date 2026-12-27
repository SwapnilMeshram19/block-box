import Svg, { Path, Polygon, Rect } from 'react-native-svg';

import { colors } from './theme';

const PATHS = {
  back: 'M15 5l-7 7 7 7',
  pause: 'M8 5v14M16 5v14',
  moves: 'M4 8h14l-4-4M20 16H6l4 4',
  restart: 'M19 12a7 7 0 1 1-2.2-5.1M19 4v4h-4',
  levels: 'M4 11l8-7 8 7M6 10v9h12v-9',
  grid: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
  best: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 20h8',
  settings:
    'M4 8h9M19 8h1M4 16h1M11 16h9M16 5.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 1 0 0-5.6M8 13.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 1 0 0-5.6',
  close: 'M6 6l12 12M18 6L6 18',
  endless:
    'M12 12c-2-3-3.6-4-5.4-4a4 4 0 0 0 0 8c1.8 0 3.4-1 5.4-4s3.6-4 5.4-4a4 4 0 0 1 0 8c-1.8 0-3.4-1-5.4-4',
  vibrate: 'M8 5h8v14H8zM4 9v6M20 9v6',
} as const;

interface Props {
  name: keyof typeof PATHS | 'play';
  size?: number;
  color?: string;
}

export function Icon({ name, size = 24, color = colors.text }: Props) {
  if (name === 'play') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M8 5l11 7-11 7z"
          fill={color}
          stroke={color}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={PATHS[name]}
        fill="none"
        stroke={color}
        strokeWidth={2.1}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const STAR =
  '17,4 20.97,11.53 29.36,12.98 23.43,19.09 24.64,27.52 17,23.76 9.36,27.52 10.57,19.09 4.64,12.98 13.03,11.53';

export function Star({ size = 24, color = colors.gold }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="4 3 26 26">
      <Polygon points={STAR} fill={color} stroke={color} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
}

export function Ice({ size = 24 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={1} y={1} width={22} height={22} rx={4} fill={colors.ice} />
      <Path
        d="M6.5 12.5l6-6M9 17.5l8.5-8.5"
        stroke={colors.iceMark}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function Lock({ size = 24 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={1} y={1} width={22} height={22} rx={4} fill={colors.stone} />
      <Rect x={7} y={11} width={10} height={7} rx={1.5} fill={colors.text} />
      <Path d="M9 11V9a3 3 0 0 1 6 0v2" fill="none" stroke={colors.text} strokeWidth={1.8} />
    </Svg>
  );
}
