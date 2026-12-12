import type { Person } from '../../shared/model';
import { t } from '../i18n';
import type { ModelIndex, Spouse } from '../state/modelIndex';
import { FONT_ALT, FONT_ALT_AR, FONT_NAME, FONT_NAME_AR, FONT_SMALL, FONT_SPOUSE, textWidth } from './measure';

export const M = {
  padX: 4,
  symbolX: 6,
  textX: 18,
  nameLine: 24,
  nameBaseline: 18,
  nameMid: 12,
  yearsLine: 16,
  yearsBaseline: 36,
  spouseLine: 26,
  spouseIndent: 18,
  spouseBoxH: 20,
  spousePad: 6,
  toggleW: 34,
  bottomPad: 4,
  altLine: 20,
  altBaseline: 16,
};

export function yearsText(p: Person): string {
  const b = p.birth?.year;
  const d = p.death?.year;
  if (b && d) return `${b} - ${d}`;
  if (b) return `${b}`;
  if (d) return `- ${d}`;
  return '';
}

export type NameMode = 'latin' | 'arabic' | 'both';

export function nameText(p: Person): string {
  const primary = p.name.primary?.trim() ?? '';
  if (p.unnamed || !primary) return t.nameNotRecorded;
  if (/^\?+$/.test(primary)) return t.unknownName;
  return primary;
}

export interface NameLines {
  main: string;
  mainAr: boolean;
  alt?: string;
  altAr?: boolean;
}

export function nameLines(p: Person, mode: NameMode, rtl: boolean): NameLines {
  const latin = nameText(p);
  const ar = p.unnamed || /^\?*$/.test(p.name.primary?.trim() ?? '') ? undefined : p.name.ar;
  if (!ar || mode === 'latin') return { main: latin, mainAr: false };
  if (mode === 'arabic') return { main: ar, mainAr: true };
  return rtl ? { main: ar, mainAr: true, alt: latin, altAr: false } : { main: latin, mainAr: false, alt: ar, altAr: true };
}

export function shownName(p: Person, mode: NameMode): string {
  const ar = p.unnamed || /^\?*$/.test(p.name.primary?.trim() ?? '') ? undefined : p.name.ar;
  return mode !== 'latin' && ar ? ar : nameText(p);
}

export function mainWidth(n: NameLines): number {
  return textWidth(n.main, n.mainAr ? FONT_NAME_AR : FONT_NAME);
}

export function altWidth(n: NameLines): number {
  return n.alt ? textWidth(n.alt, n.altAr ? FONT_ALT_AR : FONT_ALT) : 0;
}

export interface EntryBox {
  w: number;
  h: number;
  years: string;
  spouses: Spouse[];
  spouseWidths: number[];
  names: NameLines;
  altH: number;
}

export function entryBox(p: Person, index: ModelIndex, hasChildren: boolean, hidden: number, mode: NameMode = 'latin', rtl = false): EntryBox {
  const years = yearsText(p);
  const spouses = index.spousesOf(p.id, mode);
  const names = nameLines(p, mode, rtl);
  const nameW = mainWidth(names);
  const altH = names.alt ? M.altLine : 0;
  const toggle = hasChildren ? M.toggleW + (hidden ? textWidth(String(hidden), FONT_SMALL) + 4 : 0) : 0;
  let w = M.textX + nameW + 8 + toggle;
  if (years) w = Math.max(w, M.textX + textWidth(years, FONT_SMALL) + 8);
  if (names.alt) w = Math.max(w, M.textX + altWidth(names) + 8);
  const spouseWidths = spouses.map((s) => {
    const label = spouses.length > 1 ? `${s.order}. ${s.name}` : s.name;
    return textWidth(label, FONT_SPOUSE) + M.spousePad * 2 + (s.targetId ? 16 : 0);
  });
  for (const sw of spouseWidths) w = Math.max(w, M.textX + M.spouseIndent + sw + 4);
  let h = M.nameLine + altH + (years ? M.yearsLine : 0) + spouses.length * M.spouseLine + M.bottomPad;
  h = Math.max(h, 28);
  return { w: Math.ceil(w), h, years, spouses, spouseWidths, names, altH };
}

export function spouseTop(box: EntryBox, i: number): number {
  return M.nameLine + box.altH + (box.years ? M.yearsLine : 0) + i * M.spouseLine + 2;
}
