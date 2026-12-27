import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { getProgress, saveBlockFitWin } from '@/progress';
import { RoundButton } from '@/ui/Button';
import { haptics } from '@/ui/haptics';
import { Icon, Star } from '@/ui/Icon';
import { MOUNTAIN_DAWN } from '@/ui/scenes';
import { Header, Screen } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';
import { colors, radius } from '@/ui/theme';
import { BoardView, type ClearEffect } from './BoardView';
import { toFilled, type DragState } from './drag';
import { FailDialog, PauseDialog, WinDialog } from './dialogs';
import { fitsAnywhere, indexOf, movesLeft, play, rating, startLevel, type Level } from './game';
import { makeLayout, type Layout } from './layout';
import { TrayPiece } from './TrayPiece';

const HINTS: Record<number, string> = {
  1: 'Drag a piece to fill a row. Full rows clear and collect their stars.',
  2: 'Full columns clear too.',
  3: 'Collect every star before you run out of moves.',
};

/** Wait for the last line to clear before a dialog covers the board. */
const END_DELAY = 650;

interface Props {
  level: Level;
  onNext: (() => void) | null;
  onLevels: () => void;
  onRestart: () => void;
}

/** One try of one level. The parent gives it a new key to start again. */
export function BlockFitGame({ level, onNext, onLevels, onRestart }: Props) {
  const scene = MOUNTAIN_DAWN;
  const [state, setState] = useState(() => startLevel(level));
  const [clearing, setClearing] = useState<ClearEffect | null>(null);
  const [paused, setPaused] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [layout, setLayout] = useState<Layout | null>(null);

  const filled = useSharedValue(toFilled(state.board));
  const litRows = useSharedValue(0);
  const litCols = useSharedValue(0);
  const drag = useMemo<DragState>(() => ({ filled, litRows, litCols }), [filled, litRows, litCols]);

  // Drag events can arrive between two renders, so they read the newest state from here.
  const latest = useRef(state);

  const onLift = useCallback(() => haptics.pick(), []);
  const onDrop = useCallback(
    (slot: number, row: number, col: number) => {
      const before = latest.current;
      const result = play(before, { slot, row, col });
      if (!result) return;

      latest.current = result.state;
      filled.set(toFilled(result.state.board));
      setState(result.state);
      if (result.cleared.length > 0) {
        haptics.clear();
        setClearing({
          id: result.state.movesUsed,
          cells: result.cleared,
          stars: result.cleared.filter((c) => before.board[indexOf(c.row, c.col)] === 'star'),
        });
      } else {
        haptics.drop();
      }
      if (result.state.status === 'won') {
        const { score, movesUsed } = result.state;
        saveBlockFitWin(level.id, { stars: rating(level, movesUsed), score });
      }
    },
    [level, filled],
  );

  useEffect(() => {
    if (state.status === 'playing') return;
    const timer = setTimeout(() => {
      if (state.status === 'won') haptics.win();
      setShowEnd(true);
    }, END_DELAY);
    return () => clearTimeout(timer);
  }, [state.status]);

  // The phone's back button pauses first, so a level is not lost by accident.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (showEnd) return false;
        setPaused((p) => !p);
        return true;
      });
      return () => sub.remove();
    }, [showEnd]),
  );

  const usable = useMemo(
    () => state.tray.map((p) => p !== null && fitsAnywhere(state.board, p)),
    [state.board, state.tray],
  );
  const batch = Math.floor((state.next - 1) / 3);
  const left = movesLeft(state);
  const hint = HINTS[level.id];

  return (
    <View style={styles.fill}>
      <Screen>
        <Header
          title={`Level ${level.id}`}
          subtitle="Block fit"
          left={<RoundButton icon="back" label="Back to levels" onPress={onLevels} />}
          right={<RoundButton icon="pause" label="Pause" onPress={() => setPaused(true)} />}
        />
        <View style={styles.goals}>
          <View style={styles.goal}>
            <Star size={28} />
            <Txt size={20}>{`${state.starsTotal - state.starsLeft} of ${state.starsTotal}`}</Txt>
          </View>
          <View style={styles.goal}>
            <Icon name="moves" size={28} />
            <Txt size={20}>{left === 1 ? '1 move' : `${left} moves`}</Txt>
          </View>
        </View>
        <View
          style={styles.fill}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setLayout(makeLayout(width, height - (hint ? 48 : 0)));
          }}
        >
          {layout && (
            <>
              <View style={[styles.place, { left: layout.boardX, top: layout.boardY }]}>
                <BoardView
                  layout={layout}
                  board={state.board}
                  scene={scene}
                  drag={drag}
                  clearing={clearing}
                />
              </View>
              <View
                style={[
                  styles.place,
                  styles.tray,
                  {
                    left: layout.trayX,
                    top: layout.trayY,
                    width: layout.trayWidth,
                    height: layout.trayHeight,
                  },
                ]}
              />
              {hint && (
                <Txt
                  size={16}
                  weight="regular"
                  style={[
                    styles.place,
                    styles.hint,
                    {
                      top: layout.trayY + layout.trayHeight + 12,
                      left: layout.boardX,
                      width: layout.boardSize,
                    },
                  ]}
                >
                  {hint}
                </Txt>
              )}
              {state.tray.map(
                (piece, slot) =>
                  piece && (
                    <TrayPiece
                      key={`${batch}-${slot}`}
                      layout={layout}
                      slot={slot}
                      piece={piece}
                      scene={scene}
                      usable={usable[slot] ?? false}
                      onLift={onLift}
                      drag={drag}
                      onDrop={onDrop}
                    />
                  ),
              )}
            </>
          )}
        </View>
      </Screen>
      {showEnd && state.status === 'won' && (
        <WinDialog
          scene={scene}
          state={state}
          stars={rating(level, state.movesUsed)}
          best={getProgress().blockFit[level.id]?.score ?? state.score}
          onNext={onNext}
          onAgain={onRestart}
          onLevels={onLevels}
        />
      )}
      {showEnd && state.status !== 'won' && (
        <FailDialog scene={scene} state={state} onAgain={onRestart} onLevels={onLevels} />
      )}
      {paused && !showEnd && (
        <PauseDialog
          scene={scene}
          onResume={() => setPaused(false)}
          onRestart={onRestart}
          onLevels={onLevels}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  goals: { flexDirection: 'row', justifyContent: 'space-evenly', paddingTop: 4, paddingBottom: 16 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  place: { position: 'absolute' },
  tray: { borderRadius: radius, backgroundColor: colors.board },
  hint: { textAlign: 'center' },
});
