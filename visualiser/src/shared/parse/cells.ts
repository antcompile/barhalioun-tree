import type { CellRec, SheetGrid } from '../grid';
import { toA1 } from '../a1';
import { indexSheet, hasText, type IndexedSheet } from './grid';

export interface PersonCell {
  gid: number;
  r: number;
  c: number;
  rowEnd: number;
  colEnd: number;
  a1: string;
  cell: CellRec;
  hasFill: boolean;
}

export interface AnnotationCell {
  r: number;
  c: number;
  a1: string;
  text: string;
}

export interface ClassifiedTab {
  index: IndexedSheet;
  people: PersonCell[];
  annotations: AnnotationCell[];
}

export function classifyCells(sheet: SheetGrid): ClassifiedTab {
  const index = indexSheet(sheet);
  const people: PersonCell[] = [];
  const annotations: AnnotationCell[] = [];
  const sorted = [...sheet.cells].sort((a, b) => a.c - b.c || a.r - b.r);
  for (const cell of sorted) {
    if (cell.r < 2) continue;
    const merge = index.mergeAt(cell.r, cell.c);
    if (!merge && index.isCovered(cell.r, cell.c)) continue;
    const rowEnd = merge ? merge.r2 : cell.r;
    const colEnd = merge ? merge.c2 : cell.c;
    const a1 = toA1(cell.r, cell.c);
    if (cell.bg) {
      people.push({ gid: sheet.gid, r: cell.r, c: cell.c, rowEnd, colEnd, a1, cell, hasFill: true });
    } else if (hasText(cell.v) && hasText(cell.note)) {
      people.push({ gid: sheet.gid, r: cell.r, c: cell.c, rowEnd, colEnd, a1, cell, hasFill: false });
    } else if (hasText(cell.v)) {
      annotations.push({ r: cell.r, c: cell.c, a1, text: cell.v });
    }
  }
  return { index, people, annotations };
}
