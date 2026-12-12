import type { SheetGrid } from '../grid';
import { sanitise } from '../text/sanitise';
import { indexSheet } from '../parse/grid';

export const NAMES_AR_HEADERS = ['latin', 'arabic', 'status', 'kind', 'count', 'source', 'same_as', 'comment'] as const;
export type NamesArHeader = (typeof NAMES_AR_HEADERS)[number];

export interface NamesArRow {
  row: number;
  latin: string;
  arabic: string;
  status: string;
  kind: string;
  count: string;
  source: string;
  same_as: string;
  comment: string;
}

export type UsableStatus = 'ok' | 'draft' | 'skip' | 'missing';

export interface NamesArEntry {
  key: string;
  latin: string;
  arabic?: string;
  status: UsableStatus;
  sameAs?: string;
  row: number;
}

export interface NamesArProblem {
  code: 'NAMES_AR_DUPLICATE' | 'NAMES_AR_STATUS';
  row: number;
  key: string;
  detail: string;
}

export interface NamesAr {
  entries: Map<string, NamesArEntry>;
  maxPhraseWords: number;
  problems: NamesArProblem[];
}

export function namesArKey(latin: string): string {
  return sanitise(latin).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function readNamesArRows(sheet: SheetGrid): NamesArRow[] {
  const idx = indexSheet(sheet);
  const columnOf: Partial<Record<NamesArHeader, number>> = {};
  for (let c = 1; c <= idx.maxCol; c++) {
    const h = idx.cell(1, c)?.v?.trim().toLowerCase() as NamesArHeader | undefined;
    if (h && (NAMES_AR_HEADERS as readonly string[]).includes(h) && columnOf[h] === undefined) columnOf[h] = c;
  }
  const rows: NamesArRow[] = [];
  for (let r = 2; r <= idx.maxRow; r++) {
    const get = (h: NamesArHeader) => (columnOf[h] ? idx.cell(r, columnOf[h]!)?.v ?? '' : '').trim();
    const row = {
      row: r,
      latin: get('latin'),
      arabic: get('arabic'),
      status: get('status'),
      kind: get('kind'),
      count: get('count'),
      source: get('source'),
      same_as: get('same_as'),
      comment: get('comment'),
    };
    if (NAMES_AR_HEADERS.some((h) => row[h])) rows.push(row);
  }
  return rows;
}

export function usableStatus(arabic: string, status: string): { status: UsableStatus; odd: boolean } {
  const s = status.trim().toLowerCase();
  if (s === 'skip') return { status: 'skip', odd: false };
  if (!arabic.trim()) return { status: 'missing', odd: !!s && s !== 'draft' && s !== 'ok' };
  if (s === 'ok' || s === '') return { status: 'ok', odd: false };
  if (s === 'draft') return { status: 'draft', odd: false };
  return { status: 'draft', odd: true };
}

export function buildNamesAr(rows: NamesArRow[]): NamesAr {
  const entries = new Map<string, NamesArEntry>();
  const problems: NamesArProblem[] = [];
  let maxPhraseWords = 1;
  for (const r of rows) {
    const key = namesArKey(r.latin);
    if (!key) continue;
    if (entries.has(key)) {
      problems.push({ code: 'NAMES_AR_DUPLICATE', row: r.row, key, detail: `first at row ${entries.get(key)!.row}` });
      continue;
    }
    const { status, odd } = usableStatus(r.arabic, r.status);
    if (odd) problems.push({ code: 'NAMES_AR_STATUS', row: r.row, key, detail: r.status });
    const arabic = sanitise(r.arabic).trim();
    entries.set(key, {
      key,
      latin: r.latin,
      arabic: arabic || undefined,
      status,
      sameAs: r.same_as ? namesArKey(r.same_as) : undefined,
      row: r.row,
    });
    maxPhraseWords = Math.max(maxPhraseWords, key.split(' ').length);
  }
  return { entries, maxPhraseWords, problems };
}

export interface ArabicName {
  text: string;
  status: 'ok' | 'draft';
}

export function arabicFor(names: NamesAr | undefined, latin: string): ArabicName | undefined {
  if (!names || !names.entries.size) return undefined;
  const words = namesArKey(latin).split(' ').filter(Boolean);
  if (!words.length) return undefined;
  const out: string[] = [];
  let draft = false;
  for (let i = 0; i < words.length; ) {
    let matched: NamesArEntry | undefined;
    let len = 1;
    for (let n = Math.min(names.maxPhraseWords, words.length - i); n >= 1 && !matched; n--) {
      const e = names.entries.get(words.slice(i, i + n).join(' '));
      if (e) {
        matched = e;
        len = n;
      }
    }
    if (!matched || matched.status === 'skip' || matched.status === 'missing' || !matched.arabic) return undefined;
    if (matched.status === 'draft') draft = true;
    out.push(matched.arabic);
    i += len;
  }
  return { text: out.join(' '), status: draft ? 'draft' : 'ok' };
}

export function sameAsGroups(names: NamesAr | undefined): string[][] {
  if (!names) return [];
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    while (parent.get(x) !== undefined && parent.get(x) !== x) x = parent.get(x)!;
    return x;
  };
  for (const e of names.entries.values()) {
    if (!e.sameAs) continue;
    parent.set(e.key, parent.get(e.key) ?? e.key);
    parent.set(e.sameAs, parent.get(e.sameAs) ?? e.sameAs);
    parent.set(find(e.key), find(e.sameAs));
  }
  const groups = new Map<string, string[]>();
  for (const k of parent.keys()) (groups.get(find(k)) ?? groups.set(find(k), []).get(find(k))!).push(k);
  return [...groups.values()].filter((g) => g.length > 1);
}
