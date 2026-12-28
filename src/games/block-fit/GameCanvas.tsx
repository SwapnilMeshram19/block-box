/** Draws the board, the tray and the pieces on one Skia canvas. */
import { Canvas, Group, Path, RoundedRect, Skia, type SkPath } from '@shopify/react-native-skia';
import { memo, useEffect, useMemo } from 'react';
import { Easing, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors, facets, gems as gemColors, radius } from '@/ui/theme';
import { motionFor, NONE, pieceCorner, type DragState, type Motion } from './drag';
import { SIZE, type Board, type CellState } from './game';
import type { Layout } from './layout';
import { gemOf, PIECES, type Cell, type PieceId } from './pieces';
import {
  cellsPath,
  CORNER,
  FACES,
  facetPaths,
  icePath,
  lockPaths,
  piecePath,
  starsPath,
} from './shapes';

/** What the last move did, for a short effect. */
export interface MoveEffect {
  id: number;
  placed: Cell[];
  cleared: Cell[];
  clearedStars: Cell[];
  broken: Cell[];
  gems: readonly number[];
}

interface Props {
  layout: Layout;
  board: Board;
  tray: readonly (PieceId | null)[];
  batch: number;
  usable: readonly boolean[];
  gems: readonly number[];
  drag: DragState;
  effect: MoveEffect | null;
  width: number;
  height: number;
}

/** The canvas starts this far above the board, so a piece held high is not cut off. */
export const CANVAS_TOP = 60;
const WHITE = '#FFFFFF';
const LINES = Array.from({ length: SIZE }, (_, i) => i);
const ALL: Cell[] = LINES.flatMap((row) => LINES.map((col) => ({ row, col })));

const toPath = (svg: string): SkPath => Skia.Path.MakeFromSVGString(svg) ?? Skia.Path.Make();

export const GameCanvas = memo(function GameCanvas(props: Props) {
  const { layout, board, tray, batch, usable, gems, drag, effect, width, height } = props;
  const { pitch, cell, inset, boardX, boardY, boardSize } = layout;
  const { filled, stars, ice, locked } = useMemo(() => {
    const of = (...kinds: CellState[]) => ALL.filter((_, i) => kinds.includes(board[i]!));
    return { filled: of('block', 'star'), stars: of('star'), ice: of('ice'), locked: of('locked') };
  }, [board]);
  // Holes never change during a game, so this text is the same after every move.
  const holes = board.map((c) => (c === 'hole' ? 1 : 0)).join('');
  const empty = useMemo(
    () =>
      toPath(
        cellsPath(
          ALL.filter((_, i) => holes[i] === '0'),
          pitch,
          cell,
          inset,
        ),
      ),
    [holes, pitch, cell, inset],
  );

  return (
    <Canvas
      style={{
        position: 'absolute',
        left: 0,
        top: -CANVAS_TOP,
        width,
        height: height + CANVAS_TOP,
        pointerEvents: 'none',
      }}
    >
      <Group transform={[{ translateY: CANVAS_TOP }]}>
        <Group transform={[{ translateX: boardX }, { translateY: boardY }]}>
          <RoundedRect
            x={0}
            y={0}
            width={boardSize}
            height={boardSize}
            r={radius}
            color={colors.board}
          />
          <Path path={empty} color={colors.cell} />
          <Blocks layout={layout} cells={filled} stars={stars} gems={gems} />
          <Specials layout={layout} ice={ice} locked={locked} />
          {effect && <Effect key={effect.id} layout={layout} effect={effect} />}
          {LINES.map((n) => (
            <LineGlow key={`r${n}`} layout={layout} holes={holes} lit={drag.litRows} n={n} row />
          ))}
          {LINES.map((n) => (
            <LineGlow key={`c${n}`} layout={layout} holes={holes} lit={drag.litCols} n={n} />
          ))}
          {tray.map(
            (piece, slot) =>
              piece && (
                <Ghost
                  key={`${batch}-${slot}`}
                  layout={layout}
                  slot={slot}
                  piece={piece}
                  drag={drag}
                />
              ),
          )}
        </Group>
        {tray.map(
          (piece, slot) =>
            piece && (
              <PieceNode
                key={`${batch}-${slot}`}
                layout={layout}
                slot={slot}
                piece={piece}
                motion={motionFor(drag, batch, slot)}
                usable={usable[slot] ?? false}
              />
            ),
        )}
      </Group>
    </Canvas>
  );
});

/** The light on the cut faces of gems, over their plain colour. */
const Facets = memo(function Facets({ layout, cells }: { layout: Layout; cells: readonly Cell[] }) {
  const { pitch, cell, inset } = layout;
  const paths = useMemo(() => {
    const faces = facetPaths(cells, pitch, cell, inset);
    return FACES.map((name) => ({ name, path: toPath(faces[name]) }));
  }, [cells, pitch, cell, inset]);
  return paths.map(({ name, path }) => <Path key={name} path={path} color={facets[name]} />);
});

interface BlocksProps {
  layout: Layout;
  cells: Cell[];
  stars: Cell[];
  gems: readonly number[];
}

/** Filled cells. One path for each colour, and one for each face, is quick to draw. */
const Blocks = memo(function Blocks({ layout, cells, stars, gems }: BlocksProps) {
  const { pitch, cell, inset } = layout;
  const paths = useMemo(
    () => ({
      blocks: gemColors.map((color, n) => ({
        color,
        path: toPath(
          cellsPath(
            cells.filter((c) => gems[c.row * SIZE + c.col] === n),
            pitch,
            cell,
            inset,
          ),
        ),
      })),
      // The shade keeps the white star clear on bright gems.
      shade: toPath(cellsPath(stars, pitch, cell, inset)),
      stars: toPath(starsPath(stars, pitch, cell, inset)),
    }),
    [cells, stars, gems, pitch, cell, inset],
  );
  return (
    <>
      {paths.blocks.map(({ color, path }) => (
        <Path key={color} path={path} color={color} />
      ))}
      <Facets layout={layout} cells={cells} />
      <Path path={paths.shade} color={colors.textDark} opacity={0.35} />
      <Path path={paths.stars} color={WHITE} />
      <Path path={paths.stars} color={WHITE} style="stroke" strokeWidth={1.6} strokeJoin="round" />
    </>
  );
});

interface SpecialsProps {
  layout: Layout;
  ice: Cell[];
  locked: Cell[];
}

/** Ice and locked blocks. They are flat, so they stand out from the gems. */
const Specials = memo(function Specials({ layout, ice, locked }: SpecialsProps) {
  const { pitch, cell, inset } = layout;
  const paths = useMemo(() => {
    const lock = lockPaths(locked, pitch, cell, inset);
    return {
      ice: toPath(cellsPath(ice, pitch, cell, inset)),
      marks: toPath(icePath(ice, pitch, cell, inset)),
      locked: toPath(cellsPath(locked, pitch, cell, inset)),
      body: toPath(lock.body),
      bow: toPath(lock.bow),
    };
  }, [ice, locked, pitch, cell, inset]);
  const line = { style: 'stroke', strokeWidth: cell * 0.07, strokeCap: 'round' } as const;
  return (
    <>
      <Path path={paths.ice} color={colors.ice} />
      <Path path={paths.marks} color={colors.iceMark} {...line} />
      <Path path={paths.locked} color={colors.stone} />
      <Path path={paths.body} color={WHITE} />
      <Path path={paths.bow} color={WHITE} {...line} />
    </>
  );
});

/** A short flash on the placed cells, while cleared cells drift up and fade. */
function Effect({ layout, effect }: { layout: Layout; effect: MoveEffect }) {
  const { pitch, cell, inset } = layout;
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withTiming(1, { duration: 340, easing: Easing.out(Easing.quad) }));
  }, [progress]);
  const flash = useDerivedValue(() => 0.45 * Math.max(0, 1 - progress.get() * 1.8));
  const fade = useDerivedValue(() => 1 - progress.get());
  const drift = useDerivedValue(() => [{ translateY: -12 * progress.get() }]);
  const placed = useMemo(() => {
    const cells = effect.cleared.length > 0 ? effect.cleared : effect.placed;
    return toPath(cellsPath([...cells, ...effect.broken], pitch, cell, inset));
  }, [effect, pitch, cell, inset]);
  return (
    <>
      {effect.cleared.length > 0 && (
        <Group transform={drift} opacity={fade}>
          <Blocks
            layout={layout}
            cells={effect.cleared}
            stars={effect.clearedStars}
            gems={effect.gems}
          />
        </Group>
      )}
      <Path path={placed} color={WHITE} opacity={flash} />
    </>
  );
}

/** Lights up a row or column that would clear. */
function LineGlow({
  layout,
  lit,
  n,
  row,
  holes,
}: {
  layout: Layout;
  holes: string;
  lit: DragState['litRows'];
  n: number;
  row?: boolean;
}) {
  const { pitch, cell, inset } = layout;
  // Boards with holes have shorter lines.
  const inLine = LINES.filter((i) => holes[row ? n * SIZE + i : i * SIZE + n] === '0');
  const first = inLine[0] ?? 0;
  const last = inLine.at(-1) ?? 0;
  const long = (last - first) * pitch + cell + 2;
  const start = inset + first * pitch - 1;
  const across = inset + n * pitch - 1;
  const box = {
    x: row ? start : across,
    y: row ? across : start,
    width: row ? long : cell + 2,
    height: row ? cell + 2 : long,
    r: cell * CORNER + 1,
  };
  const opacity = useDerivedValue(() => (lit.get() & (1 << n) ? 1 : 0));
  return (
    <Group opacity={opacity}>
      <RoundedRect {...box} color="rgba(255,255,255,0.2)" />
      <RoundedRect {...box} color={WHITE} style="stroke" strokeWidth={2} />
    </Group>
  );
}

interface PieceProps {
  layout: Layout;
  slot: number;
  piece: PieceId;
}

/** Shows where the piece would land. */
function Ghost({ layout, slot, piece, drag }: PieceProps & { drag: DragState }) {
  const { pitch, cell, inset } = layout;
  const { active, landRow, landCol } = drag;
  const { cells } = PIECES[piece];
  const path = useMemo(
    () => toPath(cellsPath(cells, pitch, cell, inset)),
    [cells, pitch, cell, inset],
  );
  const opacity = useDerivedValue(() =>
    active.get() === slot && landRow.get() !== NONE ? 0.5 : 0,
  );
  const move = useDerivedValue(() => [
    { translateX: landCol.get() * pitch },
    { translateY: landRow.get() * pitch },
  ]);
  return (
    <Group transform={move} opacity={opacity}>
      <Path path={path} color={gemColors[gemOf(piece)]!} />
    </Group>
  );
}

/** White edge of a piece in the hand. */
const EDGE = 3;

function PieceNode({
  layout,
  slot,
  piece,
  motion,
  usable,
}: PieceProps & { motion: Motion; usable: boolean }) {
  const { pitch, cell } = layout;
  const { rows, cols, cells } = PIECES[piece];
  const width = cols * pitch;
  const height = rows * pitch;
  const restScale = Math.min(
    0.84,
    (layout.slotWidth - 12) / width,
    (layout.trayHeight - 8) / height,
  );
  // The corner of a held piece is the corner of its first cell, so the gems start at zero.
  const own = useMemo(() => ({ ...layout, inset: 0 }), [layout]);
  const paths = useMemo(() => {
    const r = Math.round(cell * CORNER);
    return {
      gems: toPath(cellsPath(cells, pitch, cell, 0)),
      back: toPath(piecePath(cells, pitch, r, 0)),
      edge: toPath(piecePath(cells, pitch, r, 0, EDGE)),
    };
  }, [cells, pitch, cell]);

  // New pieces grow into the tray.
  const grow = useSharedValue(0.6);
  useEffect(() => {
    grow.set(withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) }));
  }, [grow]);

  const { lift } = motion;
  const place = useDerivedValue(() => {
    const at = pieceCorner(layout, slot, piece, motion, lift.get());
    const scale = (restScale + (1 - restScale) * lift.get()) * grow.get();
    return [
      { translateX: at.x + (width * (1 - scale)) / 2 },
      { translateY: at.y + (height * (1 - scale)) / 2 },
      { scale },
    ];
  });

  return (
    <Group transform={place} opacity={usable ? 1 : 0.35}>
      <Group opacity={lift}>
        <Path path={paths.edge} color={WHITE} />
        <Path path={paths.back} color={colors.board} />
      </Group>
      <Path path={paths.gems} color={gemColors[gemOf(piece)]!} />
      <Facets layout={own} cells={cells} />
    </Group>
  );
}
