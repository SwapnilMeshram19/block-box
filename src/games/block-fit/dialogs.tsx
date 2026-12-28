import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Button, RoundButton } from '@/ui/Button';
import { Ice, Lock, Star } from '@/ui/Icon';
import { GemArt, type Gem } from '@/ui/GemArt';
import { Txt } from '@/ui/Txt';
import { VibrationSwitch } from '@/ui/VibrationSwitch';
import { colors, radius } from '@/ui/theme';
import type { GameState, Level } from './game';

interface DialogProps {
  above?: ReactNode;
  onClose?: () => void;
  children: ReactNode;
}

/** A few quiet gems along the top and bottom edges of the screen. */
const BACKDROP: readonly Gem[] = [
  { row: 0, col: 0, gem: 4 },
  { row: 0, col: 1, gem: 4 },
  { row: 1, col: 0, gem: 1 },
  { row: 0, col: 5, gem: 6 },
  { row: 11, col: 0, gem: 5 },
  { row: 11, col: 4, gem: 0 },
  { row: 11, col: 5, gem: 0 },
  { row: 10, col: 5, gem: 3 },
];

function Dialog({ above, onClose, children }: DialogProps) {
  const { width, height } = useWindowDimensions();
  return (
    <Animated.View entering={FadeIn.duration(220)} accessibilityViewIsModal style={styles.cover}>
      <LinearGradient
        colors={[colors.backgroundTop, colors.backgroundBottom]}
        style={StyleSheet.absoluteFill}
      />
      <GemArt
        cells={BACKDROP}
        pitch={width / 6}
        size={width / 6 - 6}
        inset={3}
        width={width}
        height={height}
        style={styles.backdrop}
      />
      {above}
      <View style={styles.panel}>
        {children}
        {onClose && (
          <View style={styles.close}>
            <RoundButton icon="close" label="Close" onPress={onClose} />
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const Title = ({ children }: { children: string }) => (
  <Txt size={32} weight="semibold" style={styles.centre} accessibilityRole="header">
    {children}
  </Txt>
);

/** One tile for each thing to collect. */
function Goals({ stars, ice }: { stars: string | false; ice: string | false }) {
  return (
    <View style={styles.goals}>
      {stars && (
        <View style={styles.goal}>
          <Star size={36} />
          <Txt size={17}>{stars}</Txt>
        </View>
      )}
      {ice && (
        <View style={styles.goal}>
          <Ice size={36} />
          <Txt size={17}>{ice}</Txt>
        </View>
      )}
    </View>
  );
}

/** What is new, on the first level that has it. */
const NEWS: Record<number, { icon: ReactNode; text: string }> = {
  11: {
    icon: <Ice size={32} />,
    text: 'New: ice. Clear its line once to break the ice, and again to clear the block.',
  },
  31: {
    icon: <Lock size={32} />,
    text: 'New: locked blocks. They never clear, but they help to fill a line.',
  },
  35: {
    icon: null,
    text: 'New: boards with missing corners. Their short lines are quicker to fill.',
  },
};

interface GoalProps {
  level: Level;
  state: GameState;
  onPlay: () => void;
  onClose: () => void;
}

export function GoalDialog({ level, state, onPlay, onClose }: GoalProps) {
  const { starsTotal, iceTotal } = state;
  const news = NEWS[level.id];
  return (
    <Dialog onClose={onClose}>
      <Title>{`Level ${level.id}`}</Title>
      <Txt size={18} style={[styles.centre, styles.gapTop]}>
        Your goal
      </Txt>
      <Goals
        stars={starsTotal > 0 && `Collect ${starsTotal} stars`}
        ice={iceTotal > 0 && `Break ${iceTotal} ice`}
      />
      <Txt size={17} style={[styles.centre, styles.news]}>
        {`You have ${level.pieces.length} moves`}
      </Txt>
      {news && (
        <View style={styles.newsRow}>
          {news.icon}
          <Txt size={16} weight="regular" style={styles.newsText}>
            {news.text}
          </Txt>
        </View>
      )}
      <View style={styles.buttons}>
        <Button label="Play" icon="play" onPress={onPlay} />
      </View>
    </Dialog>
  );
}

interface EndlessProps {
  state: GameState;
  best: number;
  isNewBest: boolean;
  onAgain: () => void;
  onLevels: () => void;
}

export function EndlessDialog({ state, best, isNewBest, onAgain, onLevels }: EndlessProps) {
  return (
    <Dialog>
      <Title>{isNewBest ? 'New best score' : 'Out of space'}</Title>
      <Txt size={18} style={[styles.centre, styles.gapTop]}>
        Score
      </Txt>
      <Txt size={54} weight="semibold" style={styles.centre}>
        {state.score.toLocaleString('en')}
      </Txt>
      <Facts
        facts={[
          [best.toLocaleString('en'), 'Best'],
          [String(state.movesUsed), 'Moves'],
          [`x${state.bestCombo}`, 'Best combo'],
        ]}
      />
      <View style={styles.buttons}>
        <Button label="Play again" icon="restart" onPress={onAgain} />
        <Button label="Levels" icon="levels" kind="quiet" small onPress={onLevels} />
      </View>
    </Dialog>
  );
}

function Facts({ facts }: { facts: [value: string, label: string][] }) {
  return (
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
  );
}

interface WinProps {
  state: GameState;
  stars: 1 | 2 | 3;
  best: number;
  onNext: (() => void) | null;
  onAgain: () => void;
  onLevels: () => void;
}

export function WinDialog({ state, stars, best, onNext, onAgain, onLevels }: WinProps) {
  return (
    <Dialog
      above={
        <View style={styles.stars} accessibilityLabel={`${stars} of 3 stars`}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={i === 1 ? styles.bigStar : null}>
              <Star size={i === 1 ? 80 : 60} color={i < stars ? colors.gold : colors.starOff} />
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
      <Facts
        facts={[
          [best.toLocaleString('en'), 'Best'],
          [String(state.movesUsed), 'Moves'],
          [`x${state.bestCombo}`, 'Best combo'],
        ]}
      />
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
  state: GameState;
  onAgain: () => void;
  onLevels: () => void;
}

export function FailDialog({ state, onAgain, onLevels }: FailProps) {
  const { starsLeft, iceLeft, status } = state;
  const toGo = [
    starsLeft > 0 && `${starsLeft} ${starsLeft === 1 ? 'star' : 'stars'}`,
    iceLeft > 0 && `${iceLeft} ice`,
  ].filter(Boolean);
  const why = status === 'noSpace' ? 'No room left' : 'No pieces left';
  return (
    <Dialog>
      <Title>{status === 'noSpace' ? 'Out of space' : 'Out of moves'}</Title>
      <Txt size={17} style={[styles.centre, styles.gapTop]}>
        {`${why}, ${toGo.join(' and ')} to go`}
      </Txt>
      <Goals
        stars={state.starsTotal > 0 && `${state.starsTotal - starsLeft} of ${state.starsTotal}`}
        ice={state.iceTotal > 0 && `${state.iceTotal - iceLeft} of ${state.iceTotal}`}
      />
      <View style={styles.buttons}>
        <Button label="Try again" icon="restart" onPress={onAgain} />
        <Button label="Levels" icon="levels" kind="quiet" small onPress={onLevels} />
      </View>
    </Dialog>
  );
}

interface PauseProps {
  onResume: () => void;
  onRestart: () => void;
  onLevels: () => void;
}

export function PauseDialog({ onResume, onRestart, onLevels }: PauseProps) {
  return (
    <Dialog>
      <Title>Paused</Title>
      <VibrationSwitch />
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
  backdrop: { position: 'absolute', opacity: 0.4 },
  close: { position: 'absolute', top: -14, right: -10 },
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
  goals: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 20 },
  goal: {
    flex: 1,
    maxWidth: 170,
    alignItems: 'center',
    gap: 6,
    padding: 14,
    borderRadius: radius,
    backgroundColor: colors.control,
  },
  news: { marginTop: 16 },
  newsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 },
  newsText: { flex: 1, lineHeight: 22 },
  buttons: { marginTop: 28, gap: 12 },
  pair: { flexDirection: 'row', gap: 12 },
  half: { flex: 1, paddingHorizontal: 8 },
});
