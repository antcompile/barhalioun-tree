import type { SheetGrid } from '../grid';
import { indexSheet, hasText } from './grid';
import { isArabic } from '../search/keys';
import { sanitise } from '../text/sanitise';

export interface RawBranch {
  row: number;
  a1: string;
  labelEn: string;
  labelAr?: string;
  link?: string;
}

const isArabicText = (s: string) => [...s].some((ch) => isArabic(ch));
const registerOf = (v: string | undefined) => {
  const m = /^\s*(\d{1,4})\s*$/.exec(v ?? '');
  return m ? String(Number(m[1])) : undefined;
};

function cleanLabel(v: string): string {
  return sanitise(v.replace(/_/g, ' ')).replace(/\s+/g, ' ').replace(/[\s\-]+$/, '').trim();
}

export interface LinksTabResult {
  branches: RawBranch[];
  labelPairs: { en: string; ar: string }[];
  arabicLabelCount: number;
}

export function readLinksTab(sheet: SheetGrid): LinksTabResult {
  const idx = indexSheet(sheet);
  let arabicHeader = idx.maxRow + 1;
  for (let r = 2; r <= idx.maxRow; r++) {
    const b = idx.cell(r, 2)?.v?.trim().toLowerCase() ?? '';
    const a = idx.cell(r, 1)?.v ?? '';
    if (b.startsWith('branch') || (a && isArabicText(a) && /-\s*$/.test(a))) {
      arabicHeader = r;
      break;
    }
  }
  const arabicByRegister = new Map<string, string>();
  let arabicLabelCount = 0;
  for (let r = arabicHeader + 1; r <= idx.maxRow; r++) {
    for (const [labelCol, regCol] of [
      [1, 3],
      [4, 6],
    ]) {
      const label = idx.cell(r, labelCol)?.v;
      const reg = registerOf(idx.cell(r, regCol)?.v);
      if (hasText(label) && isArabicText(label)) arabicLabelCount++;
      if (hasText(label) && isArabicText(label) && reg && !arabicByRegister.has(reg)) arabicByRegister.set(reg, cleanLabel(label));
    }
  }
  const branches: RawBranch[] = [];
  const labelPairs: { en: string; ar: string }[] = [];
  for (let r = 2; r < arabicHeader; r++) {
    const a = idx.cell(r, 1);
    const b = idx.cell(r, 2);
    if (!hasText(a?.v)) continue;
    const labelEn = cleanLabel(a!.v!);
    const reg = registerOf(b?.v);
    const labelAr = reg ? arabicByRegister.get(reg) : undefined;
    branches.push({ row: r, a1: `A${r}`, labelEn, labelAr, link: a?.link ?? b?.link });
    if (labelAr) labelPairs.push({ en: labelEn, ar: labelAr });
  }
  return { branches, labelPairs, arabicLabelCount };
}
