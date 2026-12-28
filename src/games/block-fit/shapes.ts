/** Turns cells into one SVG path. One path is much quicker to draw than one view for each cell. */
import type { Cell } from './pieces';

interface Corners {
  tl: number;
  tr: number;
  br: number;
  bl: number;
}

function rect(x: number, y: number, w: number, h: number, c: Corners): string {
  const arc = (r: number, dx: number, dy: number) => (r ? `a${r} ${r} 0 0 1 ${dx} ${dy}` : '');
  return [
    `M${x + c.tl} ${y}`,
    `H${x + w - c.tr}`,
    arc(c.tr, c.tr, c.tr),
    `V${y + h - c.br}`,
    arc(c.br, -c.br, c.br),
    `H${x + c.bl}`,
    arc(c.bl, -c.bl, -c.bl),
    `V${y + c.tl}`,
    arc(c.tl, c.tl, -c.tl),
    'Z',
  ].join('');
}

/** Corner size, as a part of the cell. */
export const CORNER = 0.1;

/** Separate rounded squares, as on the board. `shrink` makes each one smaller on every side. */
export function cellsPath(
  cells: readonly Cell[],
  pitch: number,
  size: number,
  inset: number,
  shrink = 0,
) {
  const r = Math.max(0, size * CORNER - shrink);
  const s = size - shrink * 2;
  return cells
    .map((c) =>
      rect(inset + c.col * pitch + shrink, inset + c.row * pitch + shrink, s, s, {
        tl: r,
        tr: r,
        br: r,
        bl: r,
      }),
    )
    .join('');
}

/** One joined block, as in the hand. `grow` makes it bigger on every side, for the white edge. */
export function piecePath(
  cells: readonly Cell[],
  pitch: number,
  radius: number,
  offset: number,
  grow = 0,
) {
  const has = (row: number, col: number) => cells.some((c) => c.row === row && c.col === col);
  const r = radius + grow;
  return cells
    .map(({ row, col }) => {
      const up = has(row - 1, col);
      const down = has(row + 1, col);
      const before = has(row, col - 1);
      const after = has(row, col + 1);
      const s = pitch + grow * 2;
      return rect(
        offset + col * pitch - grow,
        offset + row * pitch - grow,
        s + (after ? 1 : 0),
        s + (down ? 1 : 0),
        {
          tl: up || before ? 0 : r,
          tr: up || after ? 0 : r,
          br: down || after ? 0 : r,
          bl: down || before ? 0 : r,
        },
      );
    })
    .join('');
}

/** A star in the middle of each cell. */
export function starsPath(cells: readonly Cell[], pitch: number, size: number, inset: number) {
  const r = size * 0.29;
  return cells
    .map((c) => {
      const cx = inset + c.col * pitch + size / 2;
      const cy = inset + c.row * pitch + size / 2;
      const points = Array.from({ length: 10 }, (_, i) => {
        const angle = -Math.PI / 2 + (i * Math.PI) / 5;
        const length = i % 2 ? r * 0.5 : r;
        return `${(cx + Math.cos(angle) * length).toFixed(2)} ${(cy + Math.sin(angle) * length).toFixed(2)}`;
      });
      return `M${points.join('L')}Z`;
    })
    .join('');
}

/** Two short lines on each ice cell. */
export function icePath(cells: readonly Cell[], pitch: number, size: number, inset: number) {
  return cells
    .map((c) => {
      const x = inset + c.col * pitch;
      const y = inset + c.row * pitch;
      const line = (x1: number, y1: number, x2: number, y2: number) =>
        `M${x + size * x1} ${y + size * y1}L${x + size * x2} ${y + size * y2}`;
      return line(0.24, 0.52, 0.5, 0.26) + line(0.36, 0.76, 0.74, 0.38);
    })
    .join('');
}

/** The body and the bow of a small lock on each cell. */
export function lockPaths(cells: readonly Cell[], pitch: number, size: number, inset: number) {
  let body = '';
  let bow = '';
  for (const c of cells) {
    const x = inset + c.col * pitch;
    const y = inset + c.row * pitch;
    const r = size * 0.06;
    body += rect(x + size * 0.29, y + size * 0.46, size * 0.42, size * 0.3, {
      tl: r,
      tr: r,
      br: r,
      bl: r,
    });
    const b = size * 0.13;
    bow += `M${x + size / 2 - b} ${y + size * 0.47}v${-size * 0.09}a${b} ${b} 0 0 1 ${b * 2} 0v${size * 0.09}`;
  }
  return { body, bow };
}

/** Which faces of a gem there are. `facets` in the theme has their colours. */
export const FACES = ['top', 'left', 'right', 'bottom', 'shine'] as const;

/** The cut faces of a gem on each cell, one path for each face. They go over the plain colour. */
export function facetPaths(
  cells: readonly Cell[],
  pitch: number,
  size: number,
  inset: number,
): Record<(typeof FACES)[number], string> {
  const i = size * 0.24;
  const j = size - i;
  // Keeps the points of the faces inside the round corners.
  const k = size * CORNER * 0.3;
  const m = size - k;
  const each = (...points: [number, number][]) =>
    cells
      .map((c) => {
        const x = inset + c.col * pitch;
        const y = inset + c.row * pitch;
        return `M${points.map(([a, b]) => `${(x + a).toFixed(2)} ${(y + b).toFixed(2)}`).join('L')}Z`;
      })
      .join('');
  const e = size;
  const r = size * CORNER;
  return {
    top: each([r, 0], [e - r, 0], [m, k], [j, i], [i, i], [k, k]),
    left: each([0, r], [k, k], [i, i], [i, j], [k, m], [0, e - r]),
    right: each([e, r], [m, k], [j, i], [j, j], [m, m], [e, e - r]),
    bottom: each([r, e], [k, m], [i, j], [j, j], [m, m], [e - r, e]),
    shine: each([i, i], [j, i], [i, j]),
  };
}
