import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { LEVELS } from '@/games/block-fit/levels';
import { cellsPath, CORNER } from '@/games/block-fit/shapes';
import { currentLevel, useProgress, type Progress } from '@/progress';
import { Button, RoundButton } from '@/ui/Button';
import { Icon, Star } from '@/ui/Icon';
import { GemArt } from '@/ui/GemArt';
import { Header, Screen } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';
import { colors, radius } from '@/ui/theme';

/** True in Expo Go and in Block Box Dev, false in the store app. */
const TEST_APP = Constants.expoConfig?.extra?.appVariant !== 'production';
const COLUMNS = 5;
const GAP = 10;
/** Levels in one part of the map. */
const PART = 10;
const PARTS = Array.from({ length: Math.ceil(LEVELS.length / PART) }, (_, i) => i);

const open = (id: number | 'endless') =>
  router.push({ pathname: '/block-fit/[level]', params: { level: String(id) } });

export default function BlockFitLevels() {
  const { blockFit, endlessBest, endlessGame } = useProgress();
  const { width } = useWindowDimensions();
  const gridWidth = Math.min(width, 480) - 32;

  const current = currentLevel(blockFit, LEVELS.length);
  const stars = LEVELS.reduce((sum, l) => sum + (blockFit[l.id]?.stars ?? 0), 0);
  const total = LEVELS.length * 3;

  // Start with the current part on the screen, once it has been measured.
  const list = useRef<ScrollViewInstance>(null);
  const scrolled = useRef(false);
  const showPart = (y: number) => {
    if (!scrolled.current) list.current?.scrollTo({ y: Math.max(0, y - 16), animated: false });
    scrolled.current = true;
  };

  return (
    <Screen>
      <Header
        title="Block fit"
        subtitle={`Level ${current} of ${LEVELS.length}`}
        left={<RoundButton icon="back" label="Home" onPress={() => router.dismissTo('/')} />}
        right={
          <RoundButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
        }
      />
      <ScrollView ref={list} contentContainerStyle={[styles.content, { width: gridWidth }]}>
        <View style={styles.row}>
          <Txt>Stars</Txt>
          <Txt>{`${stars} of ${total}`}</Txt>
        </View>
        <View style={styles.track}>
          <View style={[styles.bar, { width: `${(stars / total) * 100}%` }]} />
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => open('endless')}
          style={({ pressed }) => [styles.endless, pressed && styles.pressed]}
        >
          <Icon name="endless" size={34} />
          <View style={styles.endlessText}>
            <Txt size={19} weight="semibold">
              Endless
            </Txt>
            <Txt size={15} color={colors.textSoft}>
              {endlessBest > 0
                ? `Best score ${endlessBest.toLocaleString('en')}`
                : 'Play until no piece fits'}
            </Txt>
          </View>
          <Txt size={16} weight="semibold">
            {endlessGame ? 'Continue' : 'Play'}
          </Txt>
        </Pressable>
        {PARTS.map((part) => (
          <View
            key={part}
            onLayout={(e) => {
              if (part > 0 && part === Math.floor((current - 1) / PART)) {
                showPart(e.nativeEvent.layout.y);
              }
            }}
          >
            <Part part={part} width={gridWidth} current={current} results={blockFit} />
          </View>
        ))}
      </ScrollView>
      <View style={[styles.footer, { width: gridWidth }]}>
        <Button label={`Play level ${current}`} icon="play" onPress={() => open(current)} />
      </View>
    </Screen>
  );
}

interface PartProps {
  part: number;
  width: number;
  current: number;
  results: Progress['blockFit'];
}

/** Gem colour of each part of the map. */
const PART_GEMS = [4, 1, 2, 6, 0];

/** Ten levels. The levels that are won, and the current one, are gems. */
function Part({ part, width, current, results }: PartProps) {
  const levels = LEVELS.slice(part * PART, (part + 1) * PART);
  const first = levels[0]!.id;
  const tile = Math.floor((width - GAP * (COLUMNS - 1)) / COLUMNS);
  const pitch = tile + GAP;
  const height = Math.ceil(levels.length / COLUMNS) * pitch - GAP;
  const isLit = (id: number) => !!results[id] || id === current;
  const lit = levels.flatMap((l, i) =>
    isLit(l.id)
      ? [
          {
            row: Math.floor(i / COLUMNS),
            col: i % COLUMNS,
            gem: PART_GEMS[part % PART_GEMS.length]!,
          },
        ]
      : [],
  );
  return (
    <>
      <View style={[styles.row, styles.section]}>
        <Txt size={18} weight="semibold">
          {`Levels ${first}–${first + levels.length - 1}`}
        </Txt>
      </View>
      <View>
        {lit.length > 0 && (
          <>
            <GemArt
              cells={lit}
              pitch={pitch}
              size={tile}
              width={width}
              height={height}
              style={StyleSheet.absoluteFill}
            />
            <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
              <Path d={cellsPath(lit, pitch, tile, 0)} fill={colors.textDark} opacity={0.3} />
            </Svg>
          </>
        )}
        <View style={styles.grid}>
          {levels.map(({ id }) => {
            const result = results[id];
            // Test builds open every level, so any of them can be tried straight away.
            const locked = id > current && !result && !TEST_APP;
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityLabel={`Level ${id}${locked ? ', locked' : ''}${result ? `, ${result.stars} stars` : ''}`}
                disabled={locked}
                onPress={() => open(id)}
                style={({ pressed }) => [
                  styles.tile,
                  { width: tile, height: tile, borderRadius: tile * CORNER },
                  !isLit(id) && styles.unlit,
                  id === current && styles.current,
                  pressed && styles.pressed,
                ]}
              >
                <Txt
                  size={isLit(id) ? 23 : 20}
                  weight="semibold"
                  color={isLit(id) ? colors.text : colors.textSoft}
                >
                  {id}
                </Txt>
                {result && (
                  <View style={styles.stars}>
                    {[1, 2, 3].map((n) => (
                      <Star
                        key={n}
                        size={12}
                        color={n <= result.stars ? colors.text : colors.starOff}
                      />
                    ))}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  content: { alignSelf: 'center', paddingTop: 12, paddingBottom: 24 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.control,
    marginTop: 10,
    overflow: 'hidden',
  },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.gold },
  endless: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 22,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radius,
    backgroundColor: colors.control,
  },
  endlessText: { flex: 1, gap: 2 },
  section: { marginTop: 28, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: { alignItems: 'center', justifyContent: 'center', gap: 3 },
  unlit: { backgroundColor: colors.cell },
  current: { borderWidth: 3, borderColor: colors.text },
  pressed: { opacity: 0.75 },
  stars: { flexDirection: 'row', gap: 2 },
  footer: { alignSelf: 'center', paddingVertical: 16 },
});
