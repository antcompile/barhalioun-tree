import type { CellRec, GridSnapshot, MergeRec, NamedRangeRec, SheetGrid } from '../../src/shared/grid';
import { parseA1, parseRange } from '../../src/shared/a1';

export const MALE = '#46bdc6';
export const FEMALE = '#ff00ff';
export const PRIEST = '#ffff00';
export const NUN = '#ff9900';
export const NOTE = 'B      D  \nS  \nE  \nN  ';

export type CellSpec = string | { v?: string; note?: string; bg?: string | null; link?: string };

export function cell(a1: string, spec: CellSpec, defaultBg = MALE): CellRec {
  const { r, c } = parseA1(a1)!;
  const s = typeof spec === 'string' ? { v: spec } : spec;
  const out: CellRec = { r, c };
  if (s.v !== undefined) out.v = s.v;
  out.note = s.note ?? (s.bg === null ? undefined : NOTE);
  if (out.note === undefined) delete out.note;
  if (s.bg !== null) out.bg = s.bg ?? defaultBg;
  if (s.link) out.link = s.link;
  return out;
}

export function merge(range: string): MergeRec {
  const r = parseRange(range)!;
  return { r1: r.r1, c1: r.c1, r2: r.r2, c2: r.c2 };
}

export function familyTab(gid: number, title: string, cells: Record<string, CellSpec>, merges: string[] = [], pad = true): SheetGrid {
  const out: CellRec[] = [
    { r: 1, c: 8, bg: MALE },
    { r: 1, c: 9, bg: FEMALE },
    { r: 1, c: 10, bg: PRIEST },
    { r: 1, c: 11, bg: NUN },
  ];
  for (const [a1, spec] of Object.entries(cells)) out.push(cell(a1, spec));
  const allMerges = merges.map(merge);
  if (pad) {
    out.push(cell('A900', { v: 'Padroot' }));
    allMerges.push(merge('A900:A910'));
    for (let i = 0; i < 10; i++) out.push(cell(`B${900 + i}`, { v: `Pad${String.fromCharCode(97 + i)}` }));
  }
  return { gid, title, index: 0, cells: out, merges: allMerges };
}

export function snapshot(sheets: SheetGrid[], namedRanges: NamedRangeRec[] = []): GridSnapshot {
  return {
    spreadsheetId: 'test',
    title: 'test',
    fetchedAt: '2026-12-12T00:00:00Z',
    sourceStamp: 'stamp',
    sheets: sheets.map((s, i) => ({ ...s, index: i })),
    namedRanges,
  };
}

export function namedRange(name: string, gid: number, range: string): NamedRangeRec {
  const r = parseRange(range)!;
  return { id: name, name, gid, r1: r.r1, c1: r.c1, r2: r.r2, c2: r.c2 };
}
