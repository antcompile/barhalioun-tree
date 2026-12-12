import type { Model, Person } from '../../shared/model';

export type Pool = 'M' | 'F' | 'U' | 'family';

export interface Spelling {
  text: string;
  key: string;
  count: number;
  personIds: string[];
  spouseOf: string[];
}

export interface SimilarPair {
  pool: Pool;
  distance: number;
  rare: Spelling;
  common: Spelling;
}

const NOT_A_NAME = new Set(['unknown', 'unkown', 'unknow', 'none', 'name', 'without', 'kids', 'children', 'with', 'from', 'family', 'the', 'and']);
const PARTICLES = new Set(['bou', 'abou', 'abu', 'abi', 'el', 'al', 'ibn', 'bin', 'de', 'la', 'di', 'dos', 'van', 'von']);

export function foldWord(w: string): string {
  return w
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

export function nameWords(raw: string): string[] {
  const out: string[] = [];
  for (const tok of raw.split(/\s+/)) {
    if (!tok) continue;
    const word = tok.replace(/^[("'“]+|[)"'”.,;:]+$/g, '');
    if (PARTICLES.has(word.toLowerCase())) continue;
    if (!/^[A-Z\u00C0-\u00DE][A-Za-z\u00C0-\u024F'’-]*$/.test(word)) break;
    out.push(word.replace(/['’-]+$/, ''));
    if (out.length === 4) break;
  }
  return out;
}

export function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const n = a.length;
  const m = b.length;
  let prev2 = new Array<number>(m + 1).fill(0);
  let prev = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const cur = new Array<number>(m + 1);
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[m];
}

export function allowedDistance(len: number): number {
  if (len < 4) return 0;
  return len >= 8 ? 2 : 1;
}

const opposite = (s: Person['sex']): Person['sex'] => (s === 'M' ? 'F' : s === 'F' ? 'M' : 'U');

export function collectSpellings(model: Model): Map<Pool, Map<string, Spelling>> {
  const pools = new Map<Pool, Map<string, Spelling>>();
  const add = (text: string, pool: Pool, personId: string | null, spouse: boolean, weight = 1) => {
    const key = foldWord(text);
    if (key.length < 4 || NOT_A_NAME.has(key)) return;
    let map = pools.get(pool);
    if (!map) pools.set(pool, (map = new Map()));
    let s = map.get(key);
    if (!s) map.set(key, (s = { text, key, count: 0, personIds: [], spouseOf: [] }));
    s.count += weight;
    if (!personId) return;
    if (spouse) {
      if (!s.spouseOf.includes(personId)) s.spouseOf.push(personId);
    } else if (!s.personIds.includes(personId)) s.personIds.push(personId);
  };
  const addName = (raw: string, sex: Person['sex'], personId: string, spouse: boolean) => {
    const words = nameWords(raw);
    words.forEach((w, i) => {
      if (i === 0) add(w, sex, personId, spouse);
      else if (i === words.length - 1) add(w, 'family', personId, spouse);
      else add(w, 'M', personId, spouse);
    });
  };
  for (const f of model.families) for (const part of f.title.split(/[/_-]/)) for (const w of part.split(/\s+/)) if (w) add(w, 'family', null, false, 5);
  const byId = new Map(model.people.map((p) => [p.id, p]));
  for (const p of model.people) {
    if (p.unnamed) continue;
    addName(p.name.primary, p.sex, p.id, false);
  }
  for (const u of model.unions) {
    const owner = byId.get(u.personId);
    if (!owner || u.partnerId || !u.partnerName) continue;
    addName(u.partnerName, opposite(owner.sex), owner.id, true);
  }
  return pools;
}

export function similarNames(model: Model): SimilarPair[] {
  const out: SimilarPair[] = [];
  for (const [pool, map] of collectSpellings(model)) {
    const list = [...map.values()].sort((a, b) => a.key.length - b.key.length || a.key.localeCompare(b.key));
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.key.length - a.key.length > 2) break;
        const max = Math.min(allowedDistance(a.key.length), allowedDistance(b.key.length));
        if (!max || a.key[0] !== b.key[0]) continue;
        const d = distance(a.key, b.key, max);
        if (d > max) continue;
        const [rare, common] = a.count < b.count || (a.count === b.count && a.key > b.key) ? [a, b] : [b, a];
        if (!rare.personIds.length && !rare.spouseOf.length) continue;
        out.push({ pool, distance: d, rare, common });
      }
    }
  }
  return out.sort((x, y) => x.rare.count - y.rare.count || y.common.count - x.common.count || x.distance - y.distance || x.rare.key.localeCompare(y.rare.key));
}

export type CheckKind = 'digits' | 'symbols' | 'lowercase' | 'capitals' | 'tripled' | 'deathBeforeBirth' | 'parentAge';

export interface Finding {
  kind: CheckKind;
  personId: string;
  spouse: boolean;
  text: string;
}

const CHECK_ORDER: CheckKind[] = ['deathBeforeBirth', 'parentAge', 'digits', 'symbols', 'lowercase', 'capitals', 'tripled'];

function nameFindings(raw: string, personId: string, spouse: boolean): Finding[] {
  const out: Finding[] = [];
  const text = raw.trim();
  if (!text || /^\?+$/.test(text)) return out;
  const head = spouse ? text.split(/\s+/).slice(0, 3).join(' ') : text;
  const push = (kind: CheckKind) => out.push({ kind, personId, spouse, text: head });
  if (/\d/.test(head)) push('digits');
  if (/[?$#*@=+<>|\\_~^]/.test(head)) push('symbols');
  const words = head.split(/\s+/).filter((w) => /^[A-Za-zÀ-ɏ]/.test(w) && !PARTICLES.has(w.toLowerCase()));
  if (words.length && (spouse ? /^[a-z]/.test(words[0]) : words.some((w) => /^[a-z]/.test(w)))) push('lowercase');
  if (words.some((w) => w.length >= 4 && w === w.toUpperCase() && /[A-Z]/.test(w))) push('capitals');
  if (words.some((w) => /([a-z])\1\1/i.test(w))) push('tripled');
  return out;
}

export function dataFindings(model: Model): Finding[] {
  const out: Finding[] = [];
  const byId = new Map(model.people.map((p) => [p.id, p]));
  for (const p of model.people) {
    if (!p.unnamed) out.push(...nameFindings(p.name.primary, p.id, false));
    const born = p.birth?.year;
    const died = p.death?.year;
    if (born !== undefined && died !== undefined && died < born) out.push({ kind: 'deathBeforeBirth', personId: p.id, spouse: false, text: `${born} / ${died}` });
    const parent = p.parentId ? byId.get(p.parentId) : undefined;
    const pb = parent?.birth?.year;
    if (born !== undefined && pb !== undefined && (born - pb < 13 || born - pb > 75)) out.push({ kind: 'parentAge', personId: p.id, spouse: false, text: `${pb} / ${born}` });
  }
  for (const u of model.unions) {
    if (u.partnerId || !u.partnerName || !byId.has(u.personId)) continue;
    out.push(...nameFindings(u.partnerName, u.personId, true));
  }
  return out.sort((a, b) => CHECK_ORDER.indexOf(a.kind) - CHECK_ORDER.indexOf(b.kind));
}
