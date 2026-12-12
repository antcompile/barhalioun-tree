import type { Model } from '../model';
import { isArabic } from '../search/keys';
import { namesArKey } from './namesAr';

export type SpellingKind = 'given' | 'family' | 'mixed';

export interface CollectedSpelling {
  key: string;
  latin: string;
  count: number;
  kind: SpellingKind;
}

const hasLatinLetter = (w: string) => /[A-Za-zÀ-ɏ]/.test(w);
const onlyDigitsOrMarks = (w: string) => /^[\d?]+$/.test(w);

export function wordsOf(text: string): string[] {
  return text
    .replace(/_/g, ' ')
    .split(/[\s\/]+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}'-]+$/gu, ''))
    .filter((w) => w && hasLatinLetter(w) && !onlyDigitsOrMarks(w) && ![...w].some((ch) => isArabic(ch)));
}

export function collectSpellings(model: Model): CollectedSpelling[] {
  const found = new Map<string, { latin: string; count: number; given: boolean; family: boolean }>();
  const add = (text: string | undefined, as: 'given' | 'family') => {
    if (!text) return;
    for (const w of wordsOf(text)) {
      const key = namesArKey(w);
      const e = found.get(key) ?? { latin: w, count: 0, given: false, family: false };
      e.count++;
      e[as] = true;
      found.set(key, e);
    }
  };
  for (const p of model.people) {
    add(p.name.primary, 'given');
    for (const a of p.name.alternates) add(a, 'given');
  }
  for (const u of model.unions) add(u.partnerName, 'family');
  for (const f of model.families) add(f.title, 'family');
  return [...found.entries()]
    .map(([key, e]) => ({ key, latin: e.latin, count: e.count, kind: (e.given && e.family ? 'mixed' : e.given ? 'given' : 'family') as SpellingKind }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}
