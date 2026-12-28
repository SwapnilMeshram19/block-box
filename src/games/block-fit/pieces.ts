/** Block fit pieces. '#' is a filled cell. Pieces never rotate. */
const SHAPES = {
  one: ['#'],
  h2: ['##'],
  v2: ['#', '#'],
  h3: ['###'],
  v3: ['#', '#', '#'],
  h4: ['####'],
  v4: ['#', '#', '#', '#'],
  h5: ['#####'],
  v5: ['#', '#', '#', '#', '#'],
  sq2: ['##', '##'],
  sq3: ['###', '###', '###'],
  r23: ['###', '###'],
  r32: ['##', '##', '##'],
  cornerBL: ['#.', '##'],
  cornerBR: ['.#', '##'],
  cornerTL: ['##', '#.'],
  cornerTR: ['##', '.#'],
  lRight: ['#.', '#.', '##'],
  lLeft: ['.#', '.#', '##'],
  lFlat: ['###', '#..'],
  jFlat: ['#..', '###'],
  tUp: ['.#.', '###'],
  tDown: ['###', '.#.'],
  sFlat: ['.##', '##.'],
  zFlat: ['##.', '.##'],
} as const;

export type PieceId = keyof typeof SHAPES;

export interface Cell {
  row: number;
  col: number;
}

export interface Piece {
  id: PieceId;
  rows: number;
  cols: number;
  cells: readonly Cell[];
}

function build(id: PieceId): Piece {
  const shape: readonly string[] = SHAPES[id];
  const cells = shape.flatMap((line, row) =>
    [...line].flatMap((ch, col) => (ch === '#' ? [{ row, col }] : [])),
  );
  return { id, rows: shape.length, cols: shape[0]!.length, cells };
}

export const PIECE_IDS = Object.keys(SHAPES) as PieceId[];

/** Number of block colours. Every shape always has the same one. */
export const GEM_COUNT = 8;
export const gemOf = (id: PieceId): number => PIECE_IDS.indexOf(id) % GEM_COUNT;

export const PIECES = Object.fromEntries(PIECE_IDS.map((id) => [id, build(id)])) as Record<
  PieceId,
  Piece
>;
