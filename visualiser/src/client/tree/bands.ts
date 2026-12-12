import type { LayoutResult } from './layout';

export interface BandRect {
  depth: number;
  x: number;
  y: number;
  w: number;
  h: number;
  odd: boolean;
  labelAt: number;
}

export function bandRects(L: LayoutResult<unknown>, extent = 20000): BandRect[] {
  const { bounds } = L;
  const h = L.orientation === 'h';
  return L.bands.map((b) => {
    const start = b.start - L.gapDepth / 2;
    const size = b.size;
    if (h) {
      const x = L.rtl ? -(start + size) : start;
      return { depth: b.depth, x, y: bounds.y0 - extent, w: size, h: bounds.y1 - bounds.y0 + 2 * extent, odd: b.depth % 2 === 1, labelAt: L.rtl ? -b.start : b.start };
    }
    return { depth: b.depth, x: bounds.x0 - extent, y: start, w: bounds.x1 - bounds.x0 + 2 * extent, h: size, odd: b.depth % 2 === 1, labelAt: b.start };
  });
}
