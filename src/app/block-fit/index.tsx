import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { LEVELS } from '@/games/block-fit/levels';
import { useProgress } from '@/progress';
import { Button } from '@/ui/Button';
import { Star } from '@/ui/Icon';
import { MOUNTAIN_DAWN } from '@/ui/scenes';
import { Header, Screen } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';
import { colors } from '@/ui/theme';

/** True in Expo Go and in Block Box Dev, false in the store app. */
const TEST_APP = Constants.expoConfig?.extra?.appVariant !== 'production';
const COLUMNS = 5;
const GAP = 10;

export default function BlockFitLevels() {
  const { blockFit } = useProgress();
  const { width } = useWindowDimensions();
  const gridWidth = Math.min(width, 480) - 32;
  const tile = Math.floor((gridWidth - GAP * (COLUMNS - 1)) / COLUMNS);
  const rows = Math.ceil(LEVELS.length / COLUMNS);
  const sceneSize = { width: gridWidth, height: rows * (tile + GAP) - GAP };

  const current = LEVELS.find((l) => !blockFit[l.id])?.id ?? LEVELS.length;
  const stars = LEVELS.reduce((sum, l) => sum + (blockFit[l.id]?.stars ?? 0), 0);
  const total = LEVELS.length * 3;
  const open = (id: number) =>
    router.push({ pathname: '/block-fit/[level]', params: { level: id } });

  return (
    <Screen>
      <Header title="Block fit" subtitle={`Level ${current} of ${LEVELS.length}`} />
      <ScrollView contentContainerStyle={[styles.content, { width: gridWidth }]}>
        <View style={styles.row}>
          <Txt>Stars</Txt>
          <Txt>{`${stars} of ${total}`}</Txt>
        </View>
        <View style={styles.track}>
          <View style={[styles.bar, { width: `${(stars / total) * 100}%` }]} />
        </View>
        <View style={[styles.row, styles.section]}>
          <Txt size={18} weight="semibold">
            {MOUNTAIN_DAWN.name}
          </Txt>
          <Txt size={15} weight="semibold" color={colors.textSoft}>
            1–10
          </Txt>
        </View>
        <View style={styles.grid}>
          {LEVELS.map((level, i) => {
            const result = blockFit[level.id];
            const isCurrent = level.id === current;
            // Test builds open every level, so any of them can be tried straight away.
            const locked = level.id > current && !result && !TEST_APP;
            const lit = !!result || isCurrent;
            const x = (i % COLUMNS) * (tile + GAP);
            const y = Math.floor(i / COLUMNS) * (tile + GAP);
            return (
              <Pressable
                key={level.id}
                accessibilityRole="button"
                accessibilityLabel={`Level ${level.id}${locked ? ', locked' : ''}${result ? `, ${result.stars} stars` : ''}`}
                disabled={locked}
                onPress={() => open(level.id)}
                style={({ pressed }) => [
                  styles.tile,
                  { width: tile, height: tile },
                  isCurrent && styles.current,
                  pressed && styles.pressed,
                ]}
              >
                {lit && (
                  <>
                    <Image
                      source={MOUNTAIN_DAWN.board}
                      resizeMode="stretch"
                      fadeDuration={0}
                      style={[styles.scene, sceneSize, { left: -x, top: -y }]}
                    />
                    <View style={styles.shade} />
                  </>
                )}
                <Txt
                  size={lit ? 23 : 20}
                  weight="semibold"
                  color={lit ? colors.text : colors.textSoft}
                >
                  {level.id}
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
      </ScrollView>
      <View style={[styles.footer, { width: gridWidth }]}>
        <Button label={`Play level ${current}`} icon="play" onPress={() => open(current)} />
      </View>
    </Screen>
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
  section: { marginTop: 32, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: {
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.cell,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  current: { borderWidth: 3, borderColor: colors.text },
  pressed: { opacity: 0.75 },
  scene: { position: 'absolute' },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: colors.textDark, opacity: 0.32 },
  stars: { flexDirection: 'row', gap: 2 },
  footer: { alignSelf: 'center', paddingVertical: 16 },
});
