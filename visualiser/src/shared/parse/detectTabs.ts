import type { SheetGrid } from '../grid';
import { indexSheet, hasText } from './grid';

export const IGNORED_GIDS = new Set([0, 1036921978, 1655500798]);
export const LINKS_GID = 1017195745;
export const README_GID = 347076964;
export const NAMES_AR_TITLE = 'Names_AR';

export type TabRole = 'family' | 'links' | 'namesAr' | 'readme' | 'ignored';

export interface LegendRun {
  c1: number;
  colours: string[];
}

export function findLegendRun(sheet: SheetGrid): LegendRun | undefined {
  const idx = indexSheet(sheet);
  let best: LegendRun | undefined;
  let run: LegendRun | undefined;
  for (let c = 1; c <= idx.maxCol + 1; c++) {
    const cell = idx.cell(1, c);
    const isSwatch = !!cell?.bg && !hasText(cell.v);
    if (isSwatch) {
      run = run ?? { c1: c, colours: [] };
      run.colours.push(cell!.bg!);
    } else {
      if (run && run.colours.length >= 3 && (!best || run.colours.length > best.colours.length)) best = run;
      run = undefined;
    }
  }
  return best;
}

function personLikeCount(sheet: SheetGrid): number {
  return sheet.cells.filter((c) => c.r >= 2 && c.bg && c.note).length;
}

function isLinksTab(sheet: SheetGrid): boolean {
  const idx = indexSheet(sheet);
  const a1 = idx.cell(1, 1)?.v?.trim().toLowerCase();
  const b1 = idx.cell(1, 2)?.v?.trim().toLowerCase();
  return (a1 === 'branch' && b1 === 'official r#') || sheet.gid === LINKS_GID;
}

export function tabRole(sheet: SheetGrid): TabRole {
  if (sheet.title.trim() === NAMES_AR_TITLE) return 'namesAr';
  if (IGNORED_GIDS.has(sheet.gid)) return 'ignored';
  if (isLinksTab(sheet)) return 'links';
  if (findLegendRun(sheet) && personLikeCount(sheet) >= 10) return 'family';
  if (sheet.gid === README_GID) return 'readme';
  return 'ignored';
}
