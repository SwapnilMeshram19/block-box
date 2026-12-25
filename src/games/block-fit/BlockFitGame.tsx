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
import { colors, radius } from '@/ui/theme';
import { BoardView, type ClearEffect } from './BoardView';
import { FailDialog, PauseDialog, WinDialog } from './dialogs';
import {
  canPlace,
  fitsAnywhere,
  indexOf,
  lineCells,
  linesFrom,
  movesLeft,
  play,
  rating,
  startLevel,
  type Board,
  type Level,
} from './game';
import { makeLayout, type Layout } from './layout';
import { PIECES, type Cell, type PieceId } from './pieces';
import { TrayPiece } from './TrayPiece';

const HINTS: Record<number, string> = {
  1: 'Drag a piece to fill a row. Full rows clear and collect their stars.',
  2: 'Full columns clear too.',
  3: 'Collect every star before you run out of moves.',
};

/** Wait for the last line to clear before a dialog covers the board. */
const END_DELAY = 650;

/** The nearest place that fits, if the player is less than one cell away from it. */
function snap(board: Board, piece: PieceId, row: number, col: number): Cell | null {
  let best: Cell | null = null;
  let bestDistance = 0.8;
  for (const r of [Math.floor(row), Math.ceil(row)]) {
    for (const c of [Math.floor(col), Math.ceil(col)]) {
      const distance = Math.hypot(r - row, c - col);
      if (distance < bestDistance && canPlace(board, piece, r, c)) {
        best = { row: r, col: c };
        bestDistance = distance;
      }
    }
  }
  return best;
}

interface Hover {
  ghost: Cell[];
  lit: Cell[];
}
const NO_HOVER: Hover = { ghost: [], lit: [] };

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
  const [hover, setHover] = useState<Hover>(NO_HOVER);
  const [clearing, setClearing] = useState<ClearEffect | null>(null);
  const [paused, setPaused] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [layout, setLayout] = useState<Layout | null>(null);

  // Drag events can arrive between two renders, so they read the newest state from here.
  const latest = useRef(state);

  const onLift = useCallback(() => haptics.pick(), []);
  const onCancel = useCallback(() => setHover(NO_HOVER), []);

  const onHover = useCallback((slot: number, row: number, col: number) => {
    const { board, tray } = latest.current;
    const piece = tray[slot];
    const spot = piece ? snap(board, piece, row, col) : null;
    if (!piece || !spot) {
      setHover(NO_HOVER);
      return;
    }
    setHover({
      ghost: PIECES[piece].cells.map((c) => ({ row: spot.row + c.row, col: spot.col + c.col })),
      lit: lineCells(linesFrom(board, piece, spot.row, spot.col)),
    });
  }, []);

  const onDrop = useCallback(
    (slot: number, row: number, col: number) => {
      setHover(NO_HOVER);
      const before = latest.current;
      const piece = before.tray[slot];
      const spot = piece ? snap(before.board, piece, row, col) : null;
      const result = spot && play(before, { slot, ...spot });
      if (!result) return;

      latest.current = result.state;
      setState(result.state);
      if (result.cleared.length > 0) {
        haptics.clear();
        setClearing({
          id: result.state.movesUsed,
          cells: result.cleared.map((c) => ({
            ...c,
            star: before.board[indexOf(c.row, c.col)] === 'star',
          })),
        });
      } else {
        haptics.drop();
      }
      if (result.state.status === 'won') {
        const { score, movesUsed } = result.state;
        saveBlockFitWin(level.id, { stars: rating(level, movesUsed), score });
      }
    },
    [level],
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
                  ghost={hover.ghost}
                  lit={hover.lit}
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
                      onHover={onHover}
                      onDrop={onDrop}
                      onCancel={onCancel}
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
