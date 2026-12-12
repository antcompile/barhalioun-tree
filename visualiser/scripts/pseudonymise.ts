import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { CellRec, GridSnapshot } from '../src/shared/grid';

interface Secret {
  yearOffset: number;
  seed: number;
}

const LATIN_RUN = /\p{Script=Latin}+/gu;
const ARABIC_RUN = /[ؠ-يٮ-ۓۺ-ۿ]+/g;
const DIGIT_RUN = /\d+/g;
const MAX_YEAR = 2030;

const KEEP_WORDS = new Set(
  `or b d s e n r young single baby kid kids ww no offspring from with all family and the of in to at a an his her their
  he she was is born died son daughter wife husband married unmarried twin twins brother sister father mother child children
  priest nun monk fr sr dr st mr mrs miss
  australia au aus brisbane melbourne argentina canada usa us america united states france germany brazil mexico venezuela uruguay
  uk england lebanon syria egypt cuba colombia chile zealand nz sweden belgium africa south north
  jan feb mar apr may jun jul aug sep sept oct nov dec january february march april june july august september october november december
  branch official names ar read me sheet http https www com`.split(/\s+/).filter(Boolean),
);

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fnv1a(s: string, seed: number): number {
  let h = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

const LATIN_ONSETS = ['b', 'd', 'f', 'g', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'z', 'br', 'dr', 'gr', 'kl', 'pl', 'st', 'tr', 'vl', 'zh'];
const LATIN_VOWELS = ['a', 'e', 'i', 'o', 'u', 'ae', 'io', 'ou'];
const LATIN_CODAS = ['', '', '', 'n', 'r', 'l', 's', 'm', 'x'];
const ARABIC_LETTERS = 'بتجدرزسشصطفقكلمنهوي'.split('');
const ARABIC_VOWELS = ['ا', 'و', 'ي', ''];

function applyCase(template: string, word: string): string {
  if (template === template.toUpperCase() && template.length > 1) return word.toUpperCase();
  if (template[0] === template[0].toUpperCase()) return word[0].toUpperCase() + word.slice(1);
  return word;
}

class TokenMap {
  private latin = new Map<string, string>();
  private arabic = new Map<string, string>();
  private taken: Set<string>;
  private rnd: () => number;

  constructor(
    private readonly secret: Secret,
    realVocabulary: Set<string>,
    private readonly keep: Set<string>,
  ) {
    this.taken = new Set(realVocabulary);
    this.rnd = mulberry32(secret.seed);
  }

  private pick<T>(list: T[]): T {
    return list[Math.floor(this.rnd() * list.length)];
  }

  private makeLatin(lengthHint: number): string {
    for (;;) {
      let w = '';
      const syllables = Math.max(1, Math.min(4, Math.round(lengthHint / 3)));
      for (let i = 0; i < syllables; i++) w += this.pick(LATIN_ONSETS) + this.pick(LATIN_VOWELS);
      w += this.pick(LATIN_CODAS);
      if (w.length >= 2 && !this.taken.has(w) && !this.keep.has(w)) {
        this.taken.add(w);
        return w;
      }
    }
  }

  private makeArabic(lengthHint: number): string {
    for (;;) {
      let w = '';
      const syllables = Math.max(1, Math.min(4, Math.round(lengthHint / 2)));
      for (let i = 0; i < syllables; i++) w += this.pick(ARABIC_LETTERS) + this.pick(ARABIC_VOWELS);
      if (w.length >= 2 && !this.taken.has(w)) {
        this.taken.add(w);
        return w;
      }
    }
  }

  latinWord(word: string): string {
    if (word.length < 2) return word;
    const key = word.toLowerCase();
    if (this.keep.has(key)) return word;
    let fake = this.latin.get(key);
    if (!fake) {
      fake = this.makeLatin(key.length);
      this.latin.set(key, fake);
    }
    return applyCase(word, fake);
  }

  arabicWord(word: string): string {
    let fake = this.arabic.get(word);
    if (!fake) {
      fake = this.makeArabic(word.length);
      this.arabic.set(word, fake);
    }
    return fake;
  }

  number(digits: string): string {
    const n = Number(digits);
    const looksLikeYear = digits.length === 4 && n >= 1700 && n <= MAX_YEAR;
    if (looksLikeYear) return String(n + this.secret.yearOffset);
    const looksLikeDayOrMonth = digits.length <= 2 && n <= 31;
    if (looksLikeDayOrMonth) return digits;
    const width = digits.length;
    const lo = width === 1 ? 0 : 10 ** (width - 1);
    const span = 10 ** width - lo;
    return String(lo + (fnv1a(digits, this.secret.seed) % span));
  }

  text(s: string): string {
    return s
      .replace(DIGIT_RUN, (d) => this.number(d))
      .replace(LATIN_RUN, (w) => this.latinWord(w))
      .replace(ARABIC_RUN, (w) => this.arabicWord(w));
  }

  linkTarget(link: string): string {
    if (link.startsWith('#rangeid=')) return `#rangeid=${this.text(link.slice('#rangeid='.length))}`;
    if (link.startsWith('#gid=')) return link;
    const web = /^(https?:\/\/)(.*)$/i.exec(link);
    if (web) return web[1] + this.text(web[2]);
    return this.text(link);
  }
}

export function realVocabularyOf(snapshot: GridSnapshot): { all: Set<string>; personNames: Set<string> } {
  const all = new Set<string>();
  const personNames = new Set<string>();
  const add = (s: string | undefined, into: Set<string>[]) => {
    if (!s) return;
    for (const m of s.matchAll(LATIN_RUN)) if (m[0].length >= 2) into.forEach((set) => set.add(m[0].toLowerCase()));
    for (const m of s.matchAll(ARABIC_RUN)) into.forEach((set) => set.add(m[0]));
  };
  for (const sh of snapshot.sheets) {
    add(sh.title, [all, personNames]);
    for (const c of sh.cells) {
      const isPersonLike = c.r >= 2 && (c.bg !== undefined || c.note !== undefined);
      add(c.v, isPersonLike ? [all, personNames] : [all]);
      add(c.note, [all]);
      add(c.link, [all]);
    }
  }
  for (const nr of snapshot.namedRanges) add(nr.name, [all, personNames]);
  return { all, personNames };
}

export function pseudonymise(snapshot: GridSnapshot, secret: Secret): GridSnapshot {
  const { all, personNames } = realVocabularyOf(snapshot);
  const keepOnlyNonNames = new Set([...KEEP_WORDS].filter((w) => !personNames.has(w)));
  const map = new TokenMap(secret, all, keepOnlyNonNames);
  const cell = (c: CellRec): CellRec => {
    const out: CellRec = { r: c.r, c: c.c };
    if (c.v !== undefined) out.v = map.text(c.v);
    if (c.note !== undefined) out.note = map.text(c.note);
    if (c.bg !== undefined) out.bg = c.bg;
    if (c.link !== undefined) out.link = map.linkTarget(c.link);
    return out;
  };
  return {
    spreadsheetId: 'pseudo',
    title: 'pseudo',
    fetchedAt: '2026-01-01T00:00:00.000Z',
    sourceStamp: 'pseudo',
    sheets: snapshot.sheets.map((sh) => ({
      gid: sh.gid,
      title: map.text(sh.title),
      index: sh.index,
      cells: sh.cells.map(cell),
      merges: sh.merges.map((m) => ({ ...m })),
    })),
    namedRanges: snapshot.namedRanges.map((nr) => ({ ...nr, id: map.text(nr.id), name: map.text(nr.name) })),
  };
}

function loadSecret(path: string): Secret {
  const envOffset = process.env.PSEUDO_YEAR_OFFSET;
  if (existsSync(path)) {
    const stored = JSON.parse(readFileSync(path, 'utf8')) as Secret;
    return envOffset ? { ...stored, yearOffset: Number(envOffset) } : stored;
  }
  const fresh: Secret = {
    yearOffset: envOffset ? Number(envOffset) : -(5 + Math.floor(Math.random() * 11)),
    seed: Math.floor(Math.random() * 2 ** 31),
  };
  writeFileSync(path, JSON.stringify(fresh, null, 2));
  return fresh;
}

function main() {
  const input = resolve(process.argv[2] ?? 'test/fixtures/real/snapshot.json');
  const output = resolve(process.argv[3] ?? 'test/fixtures/pseudo/snapshot.json');
  const secret = loadSecret(resolve('test/fixtures/real/pseudo-secret.json'));
  const real = JSON.parse(readFileSync(input, 'utf8')) as GridSnapshot;
  writeFileSync(output, JSON.stringify(pseudonymise(real, secret)));
  console.log(`wrote ${output}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
