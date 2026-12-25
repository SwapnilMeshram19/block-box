import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { setVibration, useProgress } from '@/progress';
import { Button } from '@/ui/Button';
import { Icon, Star } from '@/ui/Icon';
import type { Scene } from '@/ui/scenes';
import { Txt } from '@/ui/Txt';
import { colors, radius } from '@/ui/theme';
import type { GameState } from './game';

interface DialogProps {
  scene: Scene;
  shade: number;
  above?: ReactNode;
  children: ReactNode;
}

function Dialog({ scene, shade, above, children }: DialogProps) {
  return (
    <Animated.View entering={FadeIn.duration(220)} accessibilityViewIsModal style={styles.cover}>
      <Image source={scene.tall} resizeMode="cover" fadeDuration={0} style={styles.scene} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0C0E22', opacity: shade }]} />
      {above}
      <View style={styles.panel}>{children}</View>
    </Animated.View>
  );
}

const Title = ({ children }: { children: string }) => (
  <Txt size={32} weight="semibold" style={styles.centre} accessibilityRole="header">
    {children}
  </Txt>
);

interface WinProps {
  scene: Scene;
  state: GameState;
  stars: 1 | 2 | 3;
  best: number;
  onNext: (() => void) | null;
  onAgain: () => void;
  onLevels: () => void;
}

export function WinDialog({ scene, state, stars, best, onNext, onAgain, onLevels }: WinProps) {
  const facts = [
    [best.toLocaleString('en'), 'Best'],
    [String(state.movesUsed), 'Moves'],
    [`x${state.bestCombo}`, 'Best combo'],
  ] as const;
  return (
    <Dialog
      scene={scene}
      shade={0.1}
      above={
        <View style={styles.stars} accessibilityLabel={`${stars} of 3 stars`}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={i === 1 ? styles.bigStar : null}>
              <Star size={i === 1 ? 80 : 60} color={i < stars ? '#FFF0C4' : '#4A4F9A'} />
            </View>
          ))}
        </View>
      }
    >
      <Title>Level complete</Title>
      <Txt size={18} style={[styles.centre, styles.gapTop]}>
        Score
      </Txt>
      <Txt size={54} weight="semibold" style={styles.centre}>
        {state.score.toLocaleString('en')}
      </Txt>
      <View style={styles.facts}>
        {facts.map(([value, label]) => (
          <View key={label} style={styles.fact}>
            <Txt size={22}>{value}</Txt>
            <Txt size={15} color={colors.textSoft}>
              {label}
            </Txt>
          </View>
        ))}
      </View>
      <View style={styles.buttons}>
        <Button label="Play again" icon="restart" kind="quiet" onPress={onAgain} />
        {onNext ? (
          <Button label="Next level" icon="play" onPress={onNext} />
        ) : (
          <Button label="All levels" icon="levels" onPress={onLevels} />
        )}
      </View>
    </Dialog>
  );
}

interface FailProps {
  scene: Scene;
  state: GameState;
  onAgain: () => void;
  onLevels: () => void;
}

export function FailDialog({ scene, state, onAgain, onLevels }: FailProps) {
  const { starsLeft, starsTotal, status } = state;
  const why = status === 'noSpace' ? 'No room left' : 'No pieces left';
  return (
    <Dialog scene={scene} shade={0.5}>
      <Title>{status === 'noSpace' ? 'Out of space' : 'Out of moves'}</Title>
      <Txt size={17} style={[styles.centre, styles.gapTop]}>
        {`${why}, ${starsLeft} ${starsLeft === 1 ? 'star' : 'stars'} to go`}
      </Txt>
      <View style={styles.goal}>
        <Star size={36} />
        <Txt size={18}>{`${starsTotal - starsLeft} of ${starsTotal}`}</Txt>
      </View>
      <View style={styles.buttons}>
        <Button label="Try again" icon="restart" onPress={onAgain} />
        <Button label="Levels" icon="levels" kind="quiet" small onPress={onLevels} />
      </View>
    </Dialog>
  );
}

interface PauseProps {
  scene: Scene;
  onResume: () => void;
  onRestart: () => void;
  onLevels: () => void;
}

export function PauseDialog({ scene, onResume, onRestart, onLevels }: PauseProps) {
  const { vibration } = useProgress();
  return (
    <Dialog scene={scene} shade={0.5}>
      <Title>Paused</Title>
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: vibration }}
        accessibilityLabel="Vibration"
        onPress={() => setVibration(!vibration)}
        style={styles.setting}
      >
        <Icon name="vibrate" />
        <Txt size={20} style={styles.settingName}>
          Vibration
        </Txt>
        <View
          style={[styles.switch, { backgroundColor: vibration ? colors.switchOn : colors.starOff }]}
        >
          <View style={[styles.knob, { alignSelf: vibration ? 'flex-end' : 'flex-start' }]} />
        </View>
      </Pressable>
      <View style={styles.buttons}>
        <Button label="Resume" icon="play" onPress={onResume} />
        <View style={styles.pair}>
          <Button
            label="Restart"
            icon="restart"
            kind="quiet"
            small
            style={styles.half}
            onPress={onRestart}
          />
          <Button
            label="Levels"
            icon="levels"
            kind="quiet"
            small
            style={styles.half}
            onPress={onLevels}
          />
        </View>
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  cover: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  scene: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  panel: {
    width: '100%',
    maxWidth: 400,
    borderRadius: radius,
    backgroundColor: colors.panel,
    padding: 22,
    paddingTop: 26,
  },
  centre: { textAlign: 'center' },
  gapTop: { marginTop: 8 },
  stars: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 24 },
  bigStar: { marginBottom: 14 },
  facts: { flexDirection: 'row', marginTop: 18 },
  fact: { flex: 1, alignItems: 'center', gap: 2 },
  goal: {
    alignSelf: 'center',
    minWidth: 150,
    alignItems: 'center',
    gap: 6,
    marginTop: 22,
    padding: 14,
    borderRadius: radius,
    backgroundColor: colors.control,
  },
  buttons: { marginTop: 28, gap: 12 },
  pair: { flexDirection: 'row', gap: 12 },
  half: { flex: 1, paddingHorizontal: 8 },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 22, minHeight: 52 },
  settingName: { flex: 1 },
  switch: { width: 64, height: 36, borderRadius: 18, padding: 3 },
  knob: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.text },
});
