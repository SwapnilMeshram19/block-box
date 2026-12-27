/** Draws the board, the tray and the pieces on one Skia canvas. */
import {
  Canvas,
  Circle,
  Group,
  LinearGradient,
  Path,
  Rect,
  RoundedRect,
  Skia,
  vec,
  type SkPath,
} from '@shopify/react-native-skia';
import { memo, useEffect, useMemo } from 'react';
import { Easing, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import type { Scene } from '@/ui/scenes';
import { colors, radius } from '@/ui/theme';
import { motionFor, NONE, pieceCorner, type DragState, type Motion } from './drag';
import { SIZE, type Board, type CellState } from './game';
import type { Layout } from './layout';
import { PIECES, type Cell, type PieceId } from './pieces';
import { cellsPath, icePath, lockPaths, piecePath, starsPath } from './shapes';

/** What the last move did, for a short effect. */
export interface MoveEffect {
  id: number;
  placed: Cell[];
  cleared: Cell[];
  clearedStars: Cell[];
  broken: Cell[];
}

interface Props {
  layout: Layout;
  board: Board;
  tray: readonly (PieceId | null)[];
  batch: number;
  usable: readonly boolean[];
  scene: Scene;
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
  const { layout, board, tray, batch, usable, scene, drag, effect, width, height } = props;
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
          <Blocks layout={layout} scene={scene} cells={filled} stars={stars} />
          <Specials layout={layout} ice={ice} locked={locked} />
          {effect && <Effect key={effect.id} layout={layout} scene={scene} effect={effect} />}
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
                  scene={scene}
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
                scene={scene}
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

/** The whole scene, from its top left corner. */
const SceneArt = memo(function SceneArt({ scene, size }: { scene: Scene; size: number }) {
  const layers = useMemo(
    () =>
      scene.layers.map((l) => ({
        color: l.color,
        path: toPath(`M${l.points.map(([x, y]) => `${x * size} ${y * size}`).join('L')}Z`),
      })),
    [scene, size],
  );
  return (
    <>
      <Rect x={0} y={0} width={size} height={size}>
        <LinearGradient
          start={vec(0, 0)}
          end={vec(0, size)}
          colors={scene.sky.map((s) => s.color)}
          positions={scene.sky.map((s) => s.at)}
        />
      </Rect>
      <Circle
        cx={scene.sun.x * size}
        cy={scene.sun.y * size}
        r={scene.sun.r * size}
        color={scene.sun.color}
      />
      {layers.map((l, i) => (
        <Path key={i} path={l.path} color={l.color} />
      ))}
    </>
  );
});

interface BlocksProps {
  layout: Layout;
  scene: Scene;
  cells: Cell[];
  stars: Cell[];
}

/** Filled cells: small windows onto the scene behind the board. */
const Blocks = memo(function Blocks({ layout, scene, cells, stars }: BlocksProps) {
  const { pitch, cell, inset, boardSize } = layout;
  const paths = useMemo(
    () => ({
      edge: toPath(cellsPath(cells, pitch, cell, inset)),
      window: toPath(cellsPath(cells, pitch, cell, inset, 1)),
      // The shade keeps the white star clear on the bright sun.
      shade: toPath(cellsPath(stars, pitch, cell, inset, 1)),
      stars: toPath(starsPath(stars, pitch, cell, inset)),
    }),
    [cells, stars, pitch, cell, inset],
  );
  return (
    <>
      <Path path={paths.edge} color={WHITE} opacity={0.38} />
      <Group clip={paths.window}>
        <SceneArt scene={scene} size={boardSize} />
      </Group>
      <Path path={paths.shade} color={colors.textDark} opacity={0.3} />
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

/** Ice and locked blocks. They hide the scene, so they stand out from normal blocks. */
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
function Effect({ layout, scene, effect }: { layout: Layout; scene: Scene; effect: MoveEffect }) {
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
            scene={scene}
            cells={effect.cleared}
            stars={effect.clearedStars}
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
    r: cell * 0.18 + 1,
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
  scene: Scene;
  slot: number;
  piece: PieceId;
}

/** Shows where the piece would land, with the part of the scene that it would open. */
function Ghost({ layout, scene, slot, piece, drag }: PieceProps & { drag: DragState }) {
  const { pitch, cell, inset, boardSize } = layout;
  const { active, landRow, landCol } = drag;
  const path = useMemo(
    () => toPath(cellsPath(PIECES[piece].cells, pitch, cell, inset)),
    [piece, pitch, cell, inset],
  );
  const opacity = useDerivedValue(() => (active.get() === slot && landRow.get() !== NONE ? 1 : 0));
  const move = useDerivedValue(() => [
    { translateX: landCol.get() * pitch },
    { translateY: landRow.get() * pitch },
  ]);
  const hold = useDerivedValue(() => [
    { translateX: -landCol.get() * pitch },
    { translateY: -landRow.get() * pitch },
  ]);
  return (
    <Group transform={move} opacity={opacity}>
      <Group clip={path} opacity={0.6}>
        <Group transform={hold}>
          <SceneArt scene={scene} size={boardSize} />
        </Group>
      </Group>
    </Group>
  );
}

/** White edge of a piece in the hand. */
const EDGE = 3;

function PieceNode({
  layout,
  scene,
  slot,
  piece,
  motion,
  usable,
}: PieceProps & { motion: Motion; usable: boolean }) {
  const { pitch, boardX, boardY, boardSize } = layout;
  const { rows, cols, cells } = PIECES[piece];
  const width = cols * pitch;
  const height = rows * pitch;
  const restScale = Math.min(
    0.72,
    (layout.slotWidth - 12) / width,
    (layout.trayHeight - 8) / height,
  );
  const paths = useMemo(() => {
    const r = Math.round(layout.cell * 0.18);
    return {
      block: toPath(piecePath(cells, pitch, r, 0)),
      edge: toPath(piecePath(cells, pitch, r, 0, EDGE)),
    };
  }, [cells, pitch, layout.cell]);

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

  // The scene stays still behind the piece while the piece moves, like looking through a window.
  // In the tray the piece shows the middle of the scene, where the colours are brightest.
  const sceneMove = useDerivedValue(() => {
    const at = pieceCorner(layout, slot, piece, motion, lift.get());
    const maxY = boardSize - height;
    const x = Math.min(Math.max(at.x - boardX, 0), boardSize - width);
    const y = Math.min(Math.max(at.y - boardY, 0), maxY);
    const restY = Math.min(boardSize * 0.3, maxY);
    return [{ translateX: -x }, { translateY: -(restY + (y - restY) * lift.get()) }];
  });

  return (
    <Group transform={place} opacity={usable ? 1 : 0.35}>
      <Path path={paths.edge} color={WHITE} opacity={lift} />
      <Group clip={paths.block}>
        <Group transform={sceneMove}>
          <SceneArt scene={scene} size={boardSize} />
        </Group>
      </Group>
    </Group>
  );
}
