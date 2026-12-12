import type { GridSnapshot } from '../grid';
import { classifyByHue, normaliseHex } from '../colour';
import { findLegendRun, README_GID } from './detectTabs';
import { indexSheet } from './grid';

export type ColourClass = 'M' | 'F' | 'priest' | 'nun';
const LEGEND_ORDER: ColourClass[] = ['M', 'F', 'priest', 'nun'];

export interface TabLegend {
  byColour: Map<string, ColourClass>;
  colours: string[];
  complete: boolean;
}

export function readTabLegend(sheet: GridSnapshot['sheets'][number]): TabLegend {
  const run = findLegendRun(sheet);
  const byColour = new Map<string, ColourClass>();
  const colours = (run?.colours ?? []).slice(0, 4).map((c) => normaliseHex(c)!).filter(Boolean);
  colours.forEach((c, i) => byColour.has(c) || byColour.set(c, LEGEND_ORDER[i]));
  return { byColour, colours, complete: colours.length === 4 };
}

function readmeLegend(snapshot: GridSnapshot): Map<string, ColourClass> {
  const out = new Map<string, ColourClass>();
  const sheet = snapshot.sheets.find((s) => s.gid === README_GID);
  if (!sheet) return out;
  const idx = indexSheet(sheet);
  const words: Record<string, ColourClass> = { male: 'M', female: 'F', priest: 'priest', nun: 'nun' };
  for (let r = 1; r <= Math.min(idx.maxRow, 40); r++) {
    const swatch = normaliseHex(idx.cell(r, 1)?.bg);
    const label = idx.cell(r, 2)?.v?.trim().toLowerCase();
    if (swatch && label && words[label] && !out.has(swatch)) out.set(swatch, words[label]);
  }
  return out;
}

export function workbookColourTable(snapshot: GridSnapshot, legends: TabLegend[]): Map<string, ColourClass> {
  const table = readmeLegend(snapshot);
  for (const l of legends) for (const [c, k] of l.byColour) if (!table.has(c)) table.set(c, k);
  return table;
}

export interface ColourVerdict {
  cls?: ColourClass;
  inTabLegend: boolean;
  via: 'tab' | 'workbook' | 'hue' | 'none';
}

export function classifyColour(hex: string, tab: TabLegend, workbook: Map<string, ColourClass>): ColourVerdict {
  const c = normaliseHex(hex);
  if (!c) return { inTabLegend: false, via: 'none' };
  const own = tab.byColour.get(c);
  if (own) return { cls: own, inTabLegend: true, via: 'tab' };
  const wb = workbook.get(c);
  if (wb) return { cls: wb, inTabLegend: false, via: 'workbook' };
  const hue = classifyByHue(c);
  if (hue) return { cls: hue, inTabLegend: false, via: 'hue' };
  return { inTabLegend: false, via: 'none' };
}

export function sexAndRole(cls: ColourClass | undefined): { sex: 'M' | 'F' | 'U'; role?: 'priest' | 'nun' } {
  if (cls === 'priest') return { sex: 'M', role: 'priest' };
  if (cls === 'nun') return { sex: 'F', role: 'nun' };
  return { sex: cls ?? 'U' };
}
