import { router } from 'expo-router';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { Path } from 'react-native-svg';

import { LEVELS } from '@/games/block-fit/levels';
import { PIECES } from '@/games/block-fit/pieces';
import { cellsPath, piecePath } from '@/games/block-fit/shapes';
import { currentLevel, useProgress } from '@/progress';
import { Button, RoundButton } from './Button';
import { GemArt, type Gem } from './GemArt';
import { Screen } from './Screen';
import { Txt } from './Txt';
import { colors, radius } from './theme';

const COMING: readonly { name: string; icon: ImageSourcePropType }[] = [
  { name: 'Arrow away', icon: require('../../assets/games/arrow-away.png') },
  { name: 'Merge drop', icon: require('../../assets/games/merge-drop.png') },
  { name: 'Tower stack', icon: require('../../assets/games/tower-stack.png') },
  { name: 'Block breaker', icon: require('../../assets/games/block-breaker.png') },
  { name: 'Colour exit', icon: require('../../assets/games/colour-exit.png') },
  { name: 'Block sort', icon: require('../../assets/games/block-sort.png') },
  { name: 'Pop groups', icon: require('../../assets/games/pop-groups.png') },
  { name: 'Shape fill', icon: require('../../assets/games/shape-fill.png') },
  { name: 'Key escape', icon: require('../../assets/games/key-escape.png') },
];

export default function HomeScreen() {
  const { width: screen } = useWindowDimensions();
  const { blockFit, endlessBest, endlessGame } = useProgress();
  const width = Math.min(screen, 520) - 32;
  const level = currentLevel(blockFit, LEVELS.length);

  const play = (id: number | 'endless') =>
    router.push({ pathname: '/block-fit/[level]', params: { level: String(id) } });

  return (
    <Screen>
      <ScrollView contentContainerStyle={[styles.content, { width }]}>
        <View style={styles.top}>
          <Txt size={38} weight="semibold" accessibilityRole="header">
            Block box
          </Txt>
          <RoundButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
        </View>

        <View style={styles.card}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Block fit, all levels"
            onPress={() => router.push('/block-fit')}
          >
            <BlockFitArt width={width} />
            <View style={styles.cardText}>
              <Txt size={24} weight="semibold">
                Block fit
              </Txt>
              <Txt size={16}>{`Level ${level} of ${LEVELS.length}`}</Txt>
            </View>
          </Pressable>
          <View style={styles.buttons}>
            <Button label={`Play level ${level}`} icon="play" onPress={() => play(level)} />
            <View style={styles.pair}>
              <Button
                label="All levels"
                icon="grid"
                kind="quiet"
                small
                style={styles.half}
                onPress={() => router.push('/block-fit')}
              />
              <Button
                label="Endless"
                icon="endless"
                kind="quiet"
                small
                style={styles.half}
                onPress={() => play('endless')}
              />
            </View>
            {endlessBest > 0 && (
              <Txt size={15} color={colors.textSoft} style={styles.best}>
                {`Endless best: ${endlessBest.toLocaleString('en')}${endlessGame ? ', game in progress' : ''}`}
              </Txt>
            )}
          </View>
        </View>

        <View style={styles.more}>
          <Txt size={18} weight="semibold">
            More games
          </Txt>
          <Txt size={15} weight="semibold" color={colors.textSoft}>
            Coming soon
          </Txt>
        </View>
        <View style={styles.grid}>
          {COMING.map((game) => (
            <View key={game.name} style={[styles.tile, { width: (width - 20) / 3 }]}>
              <Image source={game.icon} fadeDuration={0} style={styles.icon} />
              <Txt size={14} numberOfLines={1}>
                {game.name}
              </Txt>
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

/** The picture on the card: gem numbers, and a dot for an empty place. */
const PICTURE = ['1.4...22', '.0446.25', '00335.55', '71133666'];
/** The piece in the hand, which would fit in the picture. */
const HELD: readonly Gem[] = PIECES.cornerTR.cells.map((c) => ({ ...c, gem: 7 }));

function BlockFitArt({ width }: { width: number }) {
  const inset = 5;
  const pitch = (width - inset * 2 + 3) / PICTURE[0]!.length;
  const cell = pitch - 3;
  const height = pitch * PICTURE.length + inset;
  const all = PICTURE.flatMap((line, row) => [...line].map((ch, col) => ({ row, col, ch })));
  const gems = all.filter((c) => c.ch !== '.').map((c) => ({ ...c, gem: Number(c.ch) }));
  // Room around the held piece for its white edge.
  const edge = 4;
  return (
    <View style={{ height, marginTop: pitch * 0.45 }}>
      <GemArt cells={gems} pitch={pitch} size={cell} inset={inset} width={width} height={height}>
        <Path
          d={cellsPath(
            all.filter((c) => c.ch === '.'),
            pitch,
            cell,
            inset,
          )}
          fill={colors.cell}
        />
      </GemArt>
      <GemArt
        cells={HELD}
        pitch={pitch}
        size={cell}
        inset={edge}
        width={pitch * 2 + edge * 2}
        height={pitch * 2 + edge * 2}
        style={[styles.held, { left: pitch * 4.1, top: -pitch * 0.4 }]}
      >
        <Path d={piecePath(HELD, pitch, 4, edge - 1.5, 3)} fill={colors.text} />
        <Path d={piecePath(HELD, pitch, 4, edge - 1.5)} fill={colors.board} />
      </GemArt>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { alignSelf: 'center', paddingTop: 10, paddingBottom: 28 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  card: { borderRadius: radius, backgroundColor: colors.board, marginTop: 14 },
  held: { position: 'absolute', pointerEvents: 'none' },
  cardText: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  buttons: { padding: 12, gap: 10 },
  pair: { flexDirection: 'row', gap: 10 },
  half: { flex: 1, paddingHorizontal: 8 },
  best: { textAlign: 'center', paddingVertical: 2 },
  more: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 26,
    marginBottom: 12,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: radius,
    backgroundColor: colors.panel,
    opacity: 0.75,
  },
  icon: { width: 88, height: 64 },
});
