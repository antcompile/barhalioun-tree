import type { FieldName, MatchedWord, SearchRecord, Tier } from './types';
import type { QueryWord } from './query';

export const FIELD_WEIGHT: Record<FieldName, number> = {
  given: 10,
  alternates: 9,
  arabic: 10,
  father: 6,
  grandfather: 5,
  fatherAr: 6,
  grandfatherAr: 5,
  family: 5,
  anchors: 3,
  spouses: 4,
  birth: 6,
  death: 5,
  register: 6,
  emigration: 4,
  notes: 1,
};

export const TIER_FACTOR: Record<Tier, number> = {
  exact: 1,
  prefix: 0.8,
  equivalent: 0.75,
  sound: 0.7,
  typo: 0.5,
  skeleton: 0.4,
};

export const DRAFT_FACTOR = 0.9;
export const APPROX_YEAR_FACTOR = 0.5;

const ALL_TIERS: Tier[] = ['exact', 'prefix', 'equivalent', 'sound', 'typo', 'skeleton'];
const ARABIC_TIERS: Tier[] = ['exact', 'prefix', 'skeleton'];

export const FIELD_TIERS: Record<FieldName, ReadonlySet<Tier>> = {
  given: new Set(ALL_TIERS),
  alternates: new Set(ALL_TIERS),
  father: new Set(ALL_TIERS),
  grandfather: new Set(ALL_TIERS),
  family: new Set(ALL_TIERS),
  spouses: new Set(ALL_TIERS),
  arabic: new Set(ARABIC_TIERS),
  fatherAr: new Set(ARABIC_TIERS),
  grandfatherAr: new Set(ARABIC_TIERS),
  anchors: new Set<Tier>(['exact', 'prefix']),
  emigration: new Set<Tier>(['exact', 'prefix', 'sound']),
  notes: new Set<Tier>(['exact', 'prefix']),
  birth: new Set<Tier>(['exact', 'prefix']),
  death: new Set<Tier>(['exact', 'prefix']),
  register: new Set<Tier>(['exact']),
};

export interface MatchOption {
  slot: string;
  field: FieldName;
  inst: number;
  tier: Tier;
  score: number;
}

export function optionScore(field: FieldName, tier: Tier, draft = false, extra = 1): number {
  return FIELD_WEIGHT[field] * TIER_FACTOR[tier] * (draft ? DRAFT_FACTOR : 1) * extra;
}

export interface Assignment {
  score: number;
  matchedCount: number;
  requiredMissing: number;
  exactCount: number;
  matched: (MatchOption | undefined)[];
}

const GIVEN_LIKE = new Set<FieldName>(['given', 'alternates', 'arabic']);
const FATHER_LIKE = new Set<FieldName>(['father', 'fatherAr']);
const GRANDFATHER_LIKE = new Set<FieldName>(['grandfather', 'grandfatherAr']);

export function lineageBonus(words: QueryWord[], matched: (MatchOption | undefined)[]): number {
  const sequence: (FieldName | undefined)[] = [];
  words.forEach((w, i) => {
    if (w.kind !== 'name') return;
    const m = matched[i];
    if (m?.field === 'family') return;
    sequence.push(m?.field);
  });
  let best = 1;
  for (let i = 0; i < sequence.length; i++) {
    if (!sequence[i] || !GIVEN_LIKE.has(sequence[i]!)) continue;
    if (sequence[i + 1] && FATHER_LIKE.has(sequence[i + 1]!)) {
      best = Math.max(best, 1.5);
      if (sequence[i + 2] && GRANDFATHER_LIKE.has(sequence[i + 2]!)) best = 2;
    }
  }
  return best;
}

export function assign(words: QueryWord[], options: MatchOption[][]): Assignment {
  const order = words
    .map((_, i) => i)
    .sort((a, b) => (options[b][0]?.score ?? 0) - (options[a][0]?.score ?? 0) || a - b);
  const used = new Set<string>();
  const matched: (MatchOption | undefined)[] = new Array(words.length);
  for (const i of order) {
    const pick = options[i].find((o) => !used.has(o.slot));
    if (!pick) continue;
    used.add(pick.slot);
    matched[i] = pick;
  }
  let score = 0;
  let matchedCount = 0;
  let requiredMissing = 0;
  let exactCount = 0;
  words.forEach((w, i) => {
    const m = matched[i];
    if (!m) {
      if (!w.optional) requiredMissing++;
      return;
    }
    score += m.score;
    matchedCount++;
    if (m.tier === 'exact') exactCount++;
  });
  score *= lineageBonus(words, matched);
  return { score, matchedCount, requiredMissing, exactCount, matched };
}

export function compareResults(
  a: { score: number; exactCount: number; rec: SearchRecord },
  b: { score: number; exactCount: number; rec: SearchRecord },
): number {
  return (
    b.score - a.score ||
    b.exactCount - a.exactCount ||
    a.rec.order.family - b.rec.order.family ||
    a.rec.order.generation - b.rec.order.generation ||
    a.rec.order.sheet - b.rec.order.sheet ||
    (a.rec.key < b.rec.key ? -1 : a.rec.key > b.rec.key ? 1 : 0)
  );
}

export function fieldValue(rec: SearchRecord, field: FieldName, inst: number): string | undefined {
  const f = rec.fields;
  switch (field) {
    case 'given':
      return f.given;
    case 'alternates':
      return f.alternates[inst];
    case 'arabic':
      return f.arabic[inst]?.text;
    case 'father':
      return f.father;
    case 'grandfather':
      return f.grandfather;
    case 'fatherAr':
      return f.fatherAr?.[inst]?.text;
    case 'grandfatherAr':
      return f.grandfatherAr?.[inst]?.text;
    case 'family':
      return f.family[inst];
    case 'anchors':
      return f.anchors[inst];
    case 'spouses':
      return f.spouses[inst];
    case 'birth':
      return f.birthYear === undefined ? undefined : String(f.birthYear);
    case 'death':
      return f.deathYear === undefined ? undefined : String(f.deathYear);
    case 'register':
      return f.register[inst];
    case 'emigration':
      return f.emigration[inst];
    case 'notes':
      return f.notes[inst];
  }
}

export function describeMatches(words: QueryWord[], rec: SearchRecord, matched: (MatchOption | undefined)[]): MatchedWord[] {
  const out: MatchedWord[] = [];
  words.forEach((w, i) => {
    const m = matched[i];
    if (m) out.push({ word: w.raw, field: m.field, tier: m.tier, value: fieldValue(rec, m.field, m.inst) });
  });
  return out;
}
