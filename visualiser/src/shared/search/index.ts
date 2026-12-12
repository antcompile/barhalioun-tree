import equivalentsData from './equivalents.json';
import { countryOf, countrySearchNames } from './countries';
import { arabicToSkeleton, consonantsOf, editDistanceWithin, k1Words, k2, k3 } from './keys';
import { parseQuery, type QueryWord } from './query';
import {
  APPROX_YEAR_FACTOR,
  FIELD_TIERS,
  assign,
  compareResults,
  describeMatches,
  optionScore,
  type MatchOption,
} from './rank';
import { foldWords, withoutAl } from './tokens';
import type { FieldName, SearchRecord, SearchResponse, SearchResult, Tier } from './types';

interface Posting {
  r: number;
  field: FieldName;
  inst: number;
  tok: number;
  draft: boolean;
}

export interface SearchIndex {
  records: SearchRecord[];
  exact: Map<string, Posting[]>;
  sound: Map<string, Set<string>>;
  skeleton: Map<string, Set<string>>;
  latinByLength: Map<number, Set<string>>;
  sortedVocab: string[] | null;
  birth: Map<number, number[]>;
  death: Map<number, number[]>;
  register: Map<string, Posting[]>;
  equivalentGroup: Map<string, number>;
  equivalentMembers: string[][];
}

export interface BuildOptions {
  sameAs?: string[][];
}

export interface SearchOptions {
  limit?: number;
}

const NAME_FIELDS = new Set<FieldName>([
  'given', 'alternates', 'arabic', 'father', 'grandfather', 'fatherAr', 'grandfatherAr', 'family', 'spouses',
]);

function pushTo<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

function addToSet<K>(map: Map<K, Set<string>>, key: K, value: string) {
  const set = map.get(key);
  if (set) set.add(value);
  else map.set(key, new Set([value]));
}

function foldMember(member: string): string {
  return k1Words(member).join('');
}

function buildEquivalents(index: SearchIndex, groups: string[][]) {
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    let root = x;
    while (parent.get(root) !== root) root = parent.get(root)!;
    parent.set(x, root);
    return root;
  };
  for (const group of groups) {
    const members = group.map(foldMember).filter(Boolean);
    for (const m of members) if (!parent.has(m)) parent.set(m, m);
    for (let i = 1; i < members.length; i++) {
      const a = find(members[0]);
      const b = find(members[i]);
      if (a !== b) parent.set(b, a);
    }
  }
  const byRoot = new Map<string, string[]>();
  for (const m of parent.keys()) pushTo(byRoot, find(m), m);
  index.equivalentMembers = [...byRoot.values()];
  index.equivalentGroup = new Map();
  index.equivalentMembers.forEach((members, gid) => members.forEach((m) => index.equivalentGroup.set(m, gid)));
}

export function createIndex(opts: BuildOptions = {}): SearchIndex {
  const index: SearchIndex = {
    records: [],
    exact: new Map(),
    sound: new Map(),
    skeleton: new Map(),
    latinByLength: new Map(),
    sortedVocab: null,
    birth: new Map(),
    death: new Map(),
    register: new Map(),
    equivalentGroup: new Map(),
    equivalentMembers: [],
  };
  buildEquivalents(index, [...(equivalentsData as string[][]), ...(opts.sameAs ?? [])]);
  return index;
}

function indexText(index: SearchIndex, r: number, field: FieldName, inst: number, text: string, draft: boolean, extra: string[] = []) {
  const words = foldWords(text);
  for (const e of extra) words.push(...foldWords(e));
  const isName = NAME_FIELDS.has(field);
  const tokens: { key: string; arabic: boolean }[] = [...words];
  if (isName && words.length >= 2) {
    const latin = words.filter((w) => !w.arabic).map((w) => w.key);
    const arabic = words.filter((w) => w.arabic).map((w) => withoutAl(w.key));
    if (latin.length >= 2) tokens.push({ key: latin.join(''), arabic: false });
    if (arabic.length >= 2) tokens.push({ key: arabic.join(''), arabic: true });
  }
  tokens.forEach((t, tok) => {
    const posting: Posting = { r, field, inst, tok, draft };
    const keys = t.arabic ? [...new Set([t.key, withoutAl(t.key)])] : [t.key];
    for (const key of keys) {
      pushTo(index.exact, key, posting);
      if (t.arabic) {
        const sk = arabicToSkeleton(key);
        if (sk) addToSet(index.skeleton, sk, key);
        continue;
      }
      if (/^\d+$/.test(key)) continue;
      addToSet(index.latinByLength, key.length, key);
      if (isName || field === 'emigration') addToSet(index.sound, k2(key), key);
      if (isName) {
        const sk = consonantsOf(k3(key));
        if (sk) addToSet(index.skeleton, sk, key);
      }
    }
  });
}

export function addRecords(index: SearchIndex, records: SearchRecord[]): void {
  index.sortedVocab = null;
  for (const rec of records) {
    const r = index.records.length;
    index.records.push(rec);
    const f = rec.fields;
    indexText(index, r, 'given', 0, f.given, false);
    f.alternates.forEach((t, i) => indexText(index, r, 'alternates', i, t, false));
    f.arabic.forEach((a, i) => indexText(index, r, 'arabic', i, a.text, a.draft));
    if (f.father) indexText(index, r, 'father', 0, f.father, false);
    if (f.grandfather) indexText(index, r, 'grandfather', 0, f.grandfather, false);
    f.fatherAr?.forEach((a, i) => indexText(index, r, 'fatherAr', i, a.text, a.draft));
    f.grandfatherAr?.forEach((a, i) => indexText(index, r, 'grandfatherAr', i, a.text, a.draft));
    f.family.forEach((t, i) => indexText(index, r, 'family', i, t, false));
    f.anchors.forEach((t, i) => indexText(index, r, 'anchors', i, t, false));
    f.spouses.forEach((t, i) => indexText(index, r, 'spouses', i, t, false));
    f.emigration.forEach((t, i) => {
      const country = countryOf(t);
      indexText(index, r, 'emigration', i, t, false, country ? countrySearchNames(country) : []);
    });
    f.notes.forEach((t, i) => indexText(index, r, 'notes', i, t, false));
    f.register.forEach((t, i) => {
      const key = t.trim();
      if (key) pushTo(index.register, key, { r, field: 'register', inst: i, tok: 0, draft: false });
    });
    if (f.birthYear !== undefined) pushTo(index.birth, f.birthYear, r);
    if (f.deathYear !== undefined) pushTo(index.death, f.deathYear, r);
  }
}

export function buildIndex(records: SearchRecord[], opts: BuildOptions = {}): SearchIndex {
  const index = createIndex(opts);
  addRecords(index, records);
  return index;
}

function sortedVocab(index: SearchIndex): string[] {
  if (!index.sortedVocab) index.sortedVocab = [...index.exact.keys()].sort();
  return index.sortedVocab;
}

function wordsWithPrefix(index: SearchIndex, prefix: string): string[] {
  const vocab = sortedVocab(index);
  let lo = 0;
  let hi = vocab.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (vocab[mid] < prefix) lo = mid + 1;
    else hi = mid;
  }
  const out: string[] = [];
  for (let i = lo; i < vocab.length && vocab[i].startsWith(prefix); i++) if (vocab[i] !== prefix) out.push(vocab[i]);
  return out;
}

type Candidates = Map<number, Map<string, MatchOption>>;

function offer(cands: Candidates, p: Posting, tier: Tier, extra = 1) {
  if (!FIELD_TIERS[p.field].has(tier)) return;
  const score = optionScore(p.field, tier, p.draft, extra);
  const slot = `${p.field}:${p.inst}:${p.tok}`;
  let perRec = cands.get(p.r);
  if (!perRec) cands.set(p.r, (perRec = new Map()));
  const prev = perRec.get(slot);
  if (!prev || prev.score < score) perRec.set(slot, { slot, field: p.field, inst: p.inst, tier, score });
}

function offerWords(index: SearchIndex, cands: Candidates, keys: Iterable<string>, tier: Tier) {
  for (const key of keys) for (const p of index.exact.get(key) ?? []) offer(cands, p, tier);
}

function offerYear(cands: Candidates, recs: number[] | undefined, field: 'birth' | 'death', tier: Tier, extra = 1) {
  for (const r of recs ?? []) offer(cands, { r, field, inst: 0, tok: 0, draft: false }, tier, extra);
}

function typoNeighbours(index: SearchIndex, word: string): string[] {
  const len = word.length;
  if (len < 4 || /\d/.test(word)) return [];
  const max = len >= 8 ? 2 : 1;
  const out: string[] = [];
  for (let l = len - max; l <= len + max; l++) {
    for (const cand of index.latinByLength.get(l) ?? []) {
      if (cand !== word && editDistanceWithin(word, cand, max)) out.push(cand);
    }
  }
  return out;
}

function candidatesForWord(index: SearchIndex, w: QueryWord): Candidates {
  const cands: Candidates = new Map();
  if (w.kind === 'year' || w.kind === 'decade') {
    const y = w.year!;
    if (w.kind === 'year') {
      offerYear(cands, index.birth.get(y), 'birth', 'exact');
      offerYear(cands, index.death.get(y), 'death', 'exact');
      for (const near of [y - 1, y + 1]) {
        const approx = (index.birth.get(near) ?? []).filter((r) => index.records[r].fields.birthApprox);
        offerYear(cands, approx, 'birth', 'exact', APPROX_YEAR_FACTOR);
      }
      offerWords(index, cands, [w.k1], 'exact');
    } else {
      for (let d = y; d < y + 10; d++) offerYear(cands, index.birth.get(d), 'birth', 'exact');
    }
    return cands;
  }
  if (w.kind === 'register' || w.kind === 'number') {
    for (const p of index.register.get(w.k1) ?? []) offer(cands, p, 'exact');
    if (w.kind === 'number') {
      offerWords(index, cands, [w.k1], 'exact');
      if (w.prefix && w.k1.length >= 2) {
        offerWords(index, cands, wordsWithPrefix(index, w.k1), 'prefix');
        for (const [year, recs] of index.birth) if (String(year).startsWith(w.k1)) offerYear(cands, recs, 'birth', 'prefix');
        for (const [year, recs] of index.death) if (String(year).startsWith(w.k1)) offerYear(cands, recs, 'death', 'prefix');
      }
    }
    return cands;
  }
  if (w.isArabic) {
    const forms = w.kaForms ?? [w.k1];
    offerWords(index, cands, forms, 'exact');
    if (w.prefix && Array.from(w.k1).length >= 2) for (const f of forms) offerWords(index, cands, wordsWithPrefix(index, f), 'prefix');
    const skeletons = new Set(forms.map(arabicToSkeleton).filter(Boolean));
    for (const sk of skeletons) offerWords(index, cands, index.skeleton.get(sk) ?? [], 'skeleton');
    return cands;
  }
  const q = w.k1;
  offerWords(index, cands, [q], 'exact');
  if (w.prefix && q.length >= 2) offerWords(index, cands, wordsWithPrefix(index, q), 'prefix');
  const group = index.equivalentGroup.get(q);
  if (group !== undefined) offerWords(index, cands, index.equivalentMembers[group].filter((m) => m !== q), 'equivalent');
  offerWords(index, cands, [...(index.sound.get(k2(q)) ?? [])].filter((m) => m !== q), 'sound');
  offerWords(index, cands, typoNeighbours(index, q), 'typo');
  const sk = consonantsOf(k3(q));
  if (sk) offerWords(index, cands, [...(index.skeleton.get(sk) ?? [])].filter((m) => m !== q), 'skeleton');
  return cands;
}

export function search(index: SearchIndex, query: string, opts: SearchOptions = {}): SearchResponse {
  const { words } = parseQuery(query);
  if (!words.length) return { total: 0, close: false, results: [] };
  const perWord = words.map((w) => candidatesForWord(index, w));
  const recs = new Set<number>();
  for (const c of perWord) for (const r of c.keys()) recs.add(r);

  const scored = [...recs].map((r) => {
    const options = perWord.map((c) => [...(c.get(r)?.values() ?? [])].sort((a, b) => b.score - a.score));
    return { r, rec: index.records[r], ...assign(words, options) };
  });

  let pool = scored.filter((s) => s.requiredMissing === 0 && s.matchedCount > 0);
  let close = false;
  if (!pool.length) {
    const most = Math.max(0, ...scored.map((s) => s.matchedCount));
    pool = most > 0 ? scored.filter((s) => s.matchedCount === most) : [];
    close = pool.length > 0;
  }
  pool.sort(compareResults);
  const limit = opts.limit ?? 50;
  const results: SearchResult[] = pool.slice(0, limit).map((s) => ({
    key: s.rec.key,
    score: Math.round(s.score * 1000) / 1000,
    close,
    matched: describeMatches(words, s.rec, s.matched),
  }));
  return { total: pool.length, close, results };
}
