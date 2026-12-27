import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { getProgress, saveBlockFitWin } from '@/progress';
import { RoundButton } from '@/ui/Button';
import { haptics } from '@/ui/haptics';
import { Icon, Star } from '@/ui/Icon';
import { MOUNTAIN_DAWN } from '@/ui/scenes';
import { Header, Screen } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';
import { motionFor, resetMotion, useDragState } from './drag';
import { FailDialog, PauseDialog, WinDialog } from './dialogs';
import { fitsAnywhere, indexOf, movesLeft, play, rating, startLevel, type Level } from './game';
import { GameCanvas, type MoveEffect } from './GameCanvas';
import { makeLayout, type Layout } from './layout';
import { PIECES } from './pieces';
import { PieceTouch } from './PieceTouch';
import { toFilled } from './snap';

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
  const [effect, setEffect] = useState<MoveEffect | null>(null);
  const [paused, setPaused] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [area, setArea] = useState<{ layout: Layout; width: number; height: number } | null>(null);

  const drag = useDragState(state.board);

  // Drag events can arrive between two renders, so they read the newest state from here.
  const latest = useRef(state);

  const onLift = useCallback(() => haptics.pick(), []);
  const onDrop = useCallback(
    (slot: number, row: number, col: number) => {
      const before = latest.current;
      const result = play(before, { slot, row, col });
      if (!result) return;

      const piece = before.tray[slot]!;
      latest.current = result.state;
      drag.filled.set(toFilled(result.state.board));
      setState(result.state);
      setEffect({
        id: result.state.movesUsed,
        placed: PIECES[piece].cells.map((c) => ({ row: row + c.row, col: col + c.col })),
        cleared: result.cleared,
        clearedStars: result.cleared.filter((c) => before.board[indexOf(c.row, c.col)] === 'star'),
      });
      if (result.cleared.length > 0) haptics.clear();
      else haptics.drop();
      if (result.state.status === 'won') {
        const { score, movesUsed } = result.state;
        saveBlockFitWin(level.id, { stars: rating(level, movesUsed), score });
      }
    },
    [level, drag],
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
  // Put the places of used pieces back to zero, ready for the next tray but one.
  useEffect(() => {
    [0, 1, 2].forEach((slot) => {
      resetMotion(motionFor(drag, batch + 1, slot));
      if (!state.tray[slot]) resetMotion(motionFor(drag, batch, slot));
    });
  }, [batch, drag, state.tray]);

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
            <Star size={36} />
            <Txt
              size={30}
              weight="semibold"
            >{`${state.starsTotal - state.starsLeft}/${state.starsTotal}`}</Txt>
          </View>
          <View style={styles.goal}>
            <Icon name="moves" size={34} />
            <Txt size={30} weight="semibold" accessibilityLabel={`${left} moves left`}>
              {left}
            </Txt>
          </View>
        </View>
        <View
          style={styles.fill}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setArea({ layout: makeLayout(width, height - (hint ? 48 : 0)), width, height });
          }}
        >
          {area && (
            <>
              <View
                accessibilityLabel="8 by 8 board"
                style={[
                  styles.place,
                  {
                    left: area.layout.boardX,
                    top: area.layout.boardY,
                    width: area.layout.boardSize,
                    height: area.layout.boardSize,
                  },
                ]}
              />
              <GameCanvas
                {...area}
                board={state.board}
                tray={state.tray}
                batch={batch}
                usable={usable}
                scene={scene}
                drag={drag}
                effect={effect}
              />
              {hint && (
                <Txt
                  size={16}
                  weight="regular"
                  style={[
                    styles.place,
                    styles.hint,
                    {
                      top: area.layout.trayY + area.layout.trayHeight + 12,
                      left: area.layout.boardX,
                      width: area.layout.boardSize,
                    },
                  ]}
                >
                  {hint}
                </Txt>
              )}
              {state.tray.map(
                (piece, slot) =>
                  piece && (
                    <PieceTouch
                      key={`${batch}-${slot}`}
                      layout={area.layout}
                      slot={slot}
                      piece={piece}
                      drag={drag}
                      motion={motionFor(drag, batch, slot)}
                      onLift={onLift}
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
  goals: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 56,
    paddingTop: 4,
    paddingBottom: 14,
  },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  place: { position: 'absolute' },
  hint: { textAlign: 'center' },
});
