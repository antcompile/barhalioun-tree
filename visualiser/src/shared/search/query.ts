import { isArabic, k1Words, kaFold, kaVariants } from './keys';

export type QueryWordKind = 'name' | 'year' | 'decade' | 'register' | 'number';

export interface QueryWord {
  raw: string;
  k1: string;
  isArabic: boolean;
  ka?: string;
  kaForms?: string[];
  prefix: boolean;
  optional: boolean;
  kind: QueryWordKind;
  year?: number;
}

export interface ParsedQuery {
  words: QueryWord[];
}

const JOINING_LATIN = new Set([
  'son', 'daughter', 'of', 'bin', 'ben', 'ibn', 'bint', 'wife', 'husband', 'born', 'died', 'in', 'from',
  'fils', 'fille', 'de', 'ne', 'nee',
]);
const JOINING_ARABIC = new Set(['بن', 'ابن', 'بنت', 'زوجه', 'زوج']);
const PARTICLES_LATIN = new Set(['al', 'el', 'l', 'abi', 'abou', 'abu', 'bou']);
const PARTICLES_ARABIC = new Set(['ال', 'ابو', 'ابي', 'بو']);

export const MIN_YEAR = 1700;
export const MAX_YEAR = 2100;

const RAW_SPLIT = /[\s,;:!?()[\]{}"،؛؟]+/u;

function westernDigits(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

function numberWord(raw: string, digits: string): QueryWord {
  const n = Number(digits);
  const kind: QueryWordKind = digits.length === 4 && n >= MIN_YEAR && n <= MAX_YEAR ? 'year' : 'number';
  return { raw, k1: digits, isArabic: false, prefix: false, optional: false, kind, year: kind === 'year' ? n : undefined };
}

function wordsOfToken(token: string): QueryWord[] {
  const registerForm = token.match(/^(\d{4})\/(\d{1,4})$/);
  if (registerForm) {
    const year = numberWord(registerForm[1], registerForm[1]);
    return [year, { raw: registerForm[2], k1: registerForm[2], isArabic: false, prefix: false, optional: false, kind: 'register' }];
  }
  const decade = token.match(/^(\d{3}0)'?s$/i);
  if (decade) {
    const y = Number(decade[1]);
    if (y >= MIN_YEAR && y <= MAX_YEAR)
      return [{ raw: token, k1: decade[1], isArabic: false, prefix: false, optional: false, kind: 'decade', year: y }];
  }
  if (isArabic(token)) {
    const ka = kaFold(token).replace(/[^\p{L}\p{N}]/gu, '');
    if (!ka) return [];
    if (/^\d+$/.test(ka)) return [numberWord(token, ka)];
    if (JOINING_ARABIC.has(ka)) return [];
    return [{ raw: token, k1: ka, isArabic: true, ka, kaForms: kaVariants(ka), prefix: false, optional: PARTICLES_ARABIC.has(ka), kind: 'name' }];
  }
  const out: QueryWord[] = [];
  for (const w of k1Words(token, { query: true })) {
    const digits = w.replace(/\?+$/, '');
    if (/^\d+$/.test(digits)) {
      out.push(numberWord(w, digits));
      continue;
    }
    if (JOINING_LATIN.has(w)) continue;
    out.push({ raw: w, k1: w, isArabic: false, prefix: false, optional: PARTICLES_LATIN.has(w), kind: 'name' });
  }
  return out;
}

export function parseQuery(text: string): ParsedQuery {
  const words: QueryWord[] = [];
  for (const token of westernDigits(text ?? '').split(RAW_SPLIT)) {
    if (token) words.push(...wordsOfToken(token));
  }
  const last = words[words.length - 1];
  if (last && (last.kind === 'name' || last.kind === 'number')) last.prefix = true;
  if (words.length && words.every((w) => w.optional)) for (const w of words) w.optional = false;
  return { words };
}
