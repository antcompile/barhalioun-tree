import type { CellRec, MergeRec, SheetGrid } from '../grid';

export interface IndexedSheet {
  sheet: SheetGrid;
  cell(r: number, c: number): CellRec | undefined;
  mergeAt(r: number, c: number): MergeRec | undefined;
  isCovered(r: number, c: number): boolean;
  maxRow: number;
  maxCol: number;
}

const pos = (r: number, c: number) => r * 100_000 + c;

export function indexSheet(sheet: SheetGrid): IndexedSheet {
  const cells = new Map<number, CellRec>();
  let maxRow = 0;
  let maxCol = 0;
  for (const c of sheet.cells) {
    cells.set(pos(c.r, c.c), c);
    maxRow = Math.max(maxRow, c.r);
    maxCol = Math.max(maxCol, c.c);
  }
  const mergeByTopLeft = new Map<number, MergeRec>();
  const covered = new Set<number>();
  for (const m of sheet.merges) {
    mergeByTopLeft.set(pos(m.r1, m.c1), m);
    for (let r = m.r1; r <= m.r2; r++)
      for (let c = m.c1; c <= m.c2; c++) if (r !== m.r1 || c !== m.c1) covered.add(pos(r, c));
    maxRow = Math.max(maxRow, m.r2);
    maxCol = Math.max(maxCol, m.c2);
  }
  return {
    sheet,
    cell: (r, c) => cells.get(pos(r, c)),
    mergeAt: (r, c) => mergeByTopLeft.get(pos(r, c)),
    isCovered: (r, c) => covered.has(pos(r, c)),
    maxRow,
    maxCol,
  };
}

export const hasText = (v: string | undefined): v is string => !!v && v.trim().length > 0;
