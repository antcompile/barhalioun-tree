import seed from './seed.json';
import translit from './translit.json';
import { namesArKey, type NamesArRow } from './namesAr';
import type { CollectedSpelling } from './collect';
import { wordsOf } from './collect';

export type DraftSource = 'links' | 'seed' | 'rule';

export interface Proposal {
  arabic: string;
  source: DraftSource;
}

const SEED = seed as Record<string, string>;
const T = translit as {
  digraphs: Record<string, string>;
  initialVowel: Record<string, string>;
  letters: Record<string, string>;
  finalLetters: Record<string, string>;
};

export function linkWordPairs(labelPairs: { en: string; ar: string }[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const { en, ar } of labelPairs) {
    const enWords = wordsOf(en);
    const arWords = ar.split(/[\s\-+]+/).filter(Boolean);
    if (enWords.length !== arWords.length) continue;
    enWords.forEach((w, i) => {
      const key = namesArKey(w);
      if (!out.has(key)) out.set(key, arWords[i]);
    });
  }
  return out;
}

export function transliterate(word: string): string {
  const w = word.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z]/g, '');
  let out = '';
  for (let i = 0; i < w.length; ) {
    const pair = w.slice(i, i + 2);
    if (i === 0 && T.initialVowel[w[0]] && !T.digraphs[pair]) {
      out += T.initialVowel[w[0]];
      i++;
      continue;
    }
    if (pair.length === 2 && T.digraphs[pair]) {
      out += T.digraphs[pair];
      i += 2;
      continue;
    }
    const last = i === w.length - 1;
    if (last && T.finalLetters[w[i]] !== undefined) out += T.finalLetters[w[i]];
    else if (w[i] === w[i - 1]) out += '';
    else out += T.letters[w[i]] ?? '';
    i++;
  }
  return out;
}

export function proposeArabic(key: string, linkPairs: Map<string, string>): Proposal | undefined {
  const fromLinks = linkPairs.get(key);
  if (fromLinks) return { arabic: fromLinks, source: 'links' };
  const fromSeed = SEED[key];
  if (fromSeed) return { arabic: fromSeed, source: 'seed' };
  const rule = transliterate(key);
  return rule ? { arabic: rule, source: 'rule' } : undefined;
}

export interface NewNamesRow {
  latin: string;
  arabic: string;
  status: 'draft';
  kind: string;
  count: number;
  source: DraftSource | '';
}

export interface NamesTabPlan {
  append: NewNamesRow[];
  updates: { row: number; count: number; kind: string }[];
  fills: { row: number; arabic: string; source: DraftSource }[];
  zeroed: number[];
}

export function planNamesTabUpdate(existing: NamesArRow[], collected: CollectedSpelling[], linkPairs: Map<string, string>): NamesTabPlan {
  const byKey = new Map<string, NamesArRow>();
  for (const r of existing) {
    const k = namesArKey(r.latin);
    if (k && !byKey.has(k)) byKey.set(k, r);
  }
  const seen = new Set<string>();
  const append: NewNamesRow[] = [];
  const updates: NamesTabPlan['updates'] = [];
  const fills: NamesTabPlan['fills'] = [];
  for (const c of collected) {
    seen.add(c.key);
    const row = byKey.get(c.key);
    if (row) {
      if (row.count !== String(c.count) || row.kind !== c.kind) updates.push({ row: row.row, count: c.count, kind: c.kind });
      const proposal = row.arabic.trim() || row.status.trim().toLowerCase() === 'skip' ? undefined : proposeArabic(c.key, linkPairs);
      if (proposal) fills.push({ row: row.row, arabic: proposal.arabic, source: proposal.source });
      continue;
    }
    const proposal = proposeArabic(c.key, linkPairs);
    append.push({ latin: c.latin, arabic: proposal?.arabic ?? '', status: 'draft', kind: c.kind, count: c.count, source: proposal?.source ?? '' });
  }
  const zeroed = existing.filter((r) => !seen.has(namesArKey(r.latin)) && r.count !== '0' && namesArKey(r.latin)).map((r) => r.row);
  return { append, updates, fills, zeroed };
}
