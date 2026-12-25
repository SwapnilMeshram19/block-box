import Svg, { Path, Polygon } from 'react-native-svg';

import { colors } from './theme';

const PATHS = {
  back: 'M15 5l-7 7 7 7',
  pause: 'M8 5v14M16 5v14',
  moves: 'M4 8h14l-4-4M20 16H6l4 4',
  restart: 'M19 12a7 7 0 1 1-2.2-5.1M19 4v4h-4',
  levels: 'M4 11l8-7 8 7M6 10v9h12v-9',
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
