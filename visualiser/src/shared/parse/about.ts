import type { SheetGrid } from '../grid';
import type { About } from '../model';
import { sanitise } from '../text/sanitise';

const THANKS = /^thanks?\b|appreciation/i;
const GENERAL = /^general\b/i;

function sectionTexts(sheet: SheetGrid, header: RegExp): string[] {
  const text = (r: number, c: number) => sanitise(sheet.cells.find((x) => x.r === r && x.c === c)?.v ?? '').trim();
  const head = sheet.cells.find((x) => x.c === 1 && header.test((x.v ?? '').trim()));
  if (!head) return [];
  const merge = sheet.merges.find((m) => m.c1 === 1 && m.r1 === head.r);
  let end: number;
  if (merge) end = merge.r2;
  else {
    const next = sheet.cells
      .filter((x) => x.c === 1 && x.r > head.r && (x.v ?? '').trim())
      .reduce((min, x) => Math.min(min, x.r), Infinity);
    end = Number.isFinite(next) ? next - 1 : head.r;
  }
  const out: string[] = [];
  for (let r = head.r; r <= end; r++) {
    const t = text(r, 2);
    if (t) out.push(t);
  }
  return out;
}

export function readAbout(sheet: SheetGrid | undefined): About | undefined {
  if (!sheet) return undefined;
  const thanks = sectionTexts(sheet, THANKS);
  const note = sectionTexts(sheet, GENERAL);
  if (!thanks.length && !note.length) return undefined;
  return { thanks, note };
}
