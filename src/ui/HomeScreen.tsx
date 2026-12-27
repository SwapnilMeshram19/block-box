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
import Svg, { Path } from 'react-native-svg';

import { LEVELS } from '@/games/block-fit/levels';
import { PIECES } from '@/games/block-fit/pieces';
import { cellsPath, piecePath } from '@/games/block-fit/shapes';
import { currentLevel, useProgress } from '@/progress';
import { Button, RoundButton } from './Button';
import { SceneArt } from './SceneArt';
import { sceneForLevel } from './scenes';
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
            <BlockFitArt width={width} level={level} />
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

const COLUMNS = 8;
const ROWS = 4;
/** Empty places in the picture, and the piece in the hand that would fill two of them. */
const GAPS = ['0,1', '0,3', '0,4', '0,5', '0,6', '1,0', '1,6'];
const HELD = PIECES.cornerTR.cells;

function BlockFitArt({ width, level }: { width: number; level: number }) {
  const scene = sceneForLevel(level);
  const inset = 4;
  const pitch = (width - inset * 2 + 3) / COLUMNS;
  const cell = pitch - 3;
  const height = pitch * ROWS + inset;
  const all = Array.from({ length: ROWS * COLUMNS }, (_, i) => ({
    row: Math.floor(i / COLUMNS),
    col: i % COLUMNS,
  }));
  const isGap = (c: { row: number; col: number }) => GAPS.includes(`${c.row},${c.col}`);
  const corner = Math.round(cell * 0.18);
  // The piece shows the part of the scene near the sun, and floats at the top right.
  const from = pitch * 1.3;
  const held = (grow: number) => piecePath(HELD, pitch, corner, from, grow);
  return (
    <View style={{ height, marginTop: pitch * 0.45 }}>
      <SceneArt
        scene={scene}
        width={width}
        height={height}
        window={cellsPath(
          all.filter((c) => !isGap(c)),
          pitch,
          cell,
          inset,
        )}
      >
        <Path d={cellsPath(all.filter(isGap), pitch, cell, inset)} fill={colors.cell} />
      </SceneArt>
      <View style={[styles.held, { left: inset + pitch * 5.12 - from, top: -pitch * 0.4 - from }]}>
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Path d={held(3)} fill={colors.text} />
        </Svg>
        <SceneArt
          scene={scene}
          width={width}
          height={height}
          window={held(0)}
          style={StyleSheet.absoluteFill}
        />
      </View>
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
