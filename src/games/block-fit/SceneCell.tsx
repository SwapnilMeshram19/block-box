import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Star } from '@/ui/Icon';
import type { Scene } from '@/ui/scenes';
import { colors } from '@/ui/theme';

interface Props {
  scene: Scene;
  /** Place and size on the board, and the size of the whole board. */
  x: number;
  y: number;
  size: number;
  boardSize: number;
  star?: boolean;
}

/** One filled cell: a small window onto the scene behind the board. */
export const SceneCell = memo(function SceneCell({ scene, x, y, size, boardSize, star }: Props) {
  const radius = Math.round(size * 0.18);
  return (
    <View
      style={[styles.edge, { left: x, top: y, width: size, height: size, borderRadius: radius }]}
    >
      <View style={[styles.window, { borderRadius: radius - 1 }]}>
        <Image
          source={scene.board}
          fadeDuration={0}
          style={{
            position: 'absolute',
            left: -x - 1,
            top: -y - 1,
            width: boardSize,
            height: boardSize,
          }}
        />
        {star && (
          <View style={styles.star}>
            <Star size={size * 0.62} color={colors.text} />
          </View>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  edge: { position: 'absolute', backgroundColor: colors.blockEdge, padding: 1 },
  window: { flex: 1, overflow: 'hidden', backgroundColor: colors.cell },
  // The shade keeps the white star clear on the bright sun.
  star: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(26,22,54,0.3)',
  },
});
