const SPECIAL_LATIN: Record<string, string> = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ł: 'l', đ: 'd', ı: 'i' };
const K1_SEPARATORS = /[\s\-_/,()[\]{}<>;:!?"+&=|\\~*#@%^]+/u;
const INNER_DROPPED = /['`.‘’ʼ]/g;

const ARABIC_RANGE = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;

export function isArabic(word: string): boolean {
  return ARABIC_RANGE.test(word);
}

function chatDigits(word: string): string {
  if (!/\d/.test(word) || !/\p{L}/u.test(word)) return word;
  return word.replace(/[32]/g, '').replace(/7/g, 'h').replace(/5/g, 'kh');
}

function k1Fold(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[ßæœøłđı]/g, (ch) => SPECIAL_LATIN[ch] ?? ch);
}

export function k1Words(text: string, opts: { query?: boolean } = {}): string[] {
  if (!text) return [];
  const out: string[] = [];
  for (const raw of k1Fold(text).split(K1_SEPARATORS)) {
    let w = raw.replace(INNER_DROPPED, '');
    if (opts.query) w = chatDigits(w);
    if (w) out.push(w);
  }
  return out;
}

const VOWEL_GROUPS: [string, string][] = [
  ['ou', 'o'], ['oo', 'o'], ['au', 'o'],
  ['ei', 'e'], ['ee', 'e'], ['ie', 'e'], ['ey', 'e'], ['ay', 'e'], ['ai', 'e'],
  ['aa', 'a'],
  ['u', 'o'], ['o', 'o'], ['i', 'e'], ['y', 'e'], ['e', 'e'],
];
const VOWELS_AFTER_K2 = 'aeo';
const isVowelLetter = (ch: string | undefined) => !!ch && 'aeiouy'.includes(ch);

function foldVowelGroups(w: string): string {
  let out = '';
  let i = 0;
  while (i < w.length) {
    if (i === 0 && w[0] === 'y' && isVowelLetter(w[1])) {
      out += 'y';
      i = 1;
      continue;
    }
    let matched = false;
    for (const [from, to] of VOWEL_GROUPS) {
      if (w.startsWith(from, i)) {
        out += to;
        i += from.length;
        matched = true;
        break;
      }
    }
    if (!matched) out += w[i++];
  }
  return out;
}

export function k2(word: string): string {
  let w = word
    .replace(/ph/g, 'f')
    .replace(/ck/g, 'k')
    .replace(/q/g, 'k')
    .replace(/dj/g, 'j')
    .replace(/gh/g, 'g')
    .replace(/th/g, 't')
    .replace(/dh/g, 'd')
    .replace(/ch/g, 'sh')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/g(?=[eiy])/g, 'j')
    .replace(/v/g, 'f')
    .replace(/p/g, 'b')
    .replace(/ou(?=[aeiouy])/g, 'w');
  w = foldVowelGroups(w);
  w = w.replace(/(.)\1+/g, '$1');
  w = w.replace(/([aeo])h$/, '$1');
  return w;
}

function consonantUnits(skeleton: string): number {
  return skeleton.replace(/kh|sh/g, 'K').replace(/[aeo]/g, '').length;
}

export function k3(word: string): string {
  const w = k2(word);
  if (!w) return '';
  const skeleton = w[0] + w.slice(1).replace(/[aeo]/g, '');
  const consonants = VOWELS_AFTER_K2.includes(w[0]) ? skeleton.slice(1) : skeleton;
  return consonantUnits(consonants) >= 2 ? skeleton : '';
}

export function consonantsOf(k3key: string): string {
  return k3key && VOWELS_AFTER_K2.includes(k3key[0]) ? k3key.slice(1) : k3key;
}

const ARABIC_SPLIT = /[\s،؛؟۔.,;:!?"'()[\]{}\-_/\\|*#«»]+/u;

export function kaFold(word: string): string {
  return word
    .normalize('NFKC')
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[​-‏؜‪-‮⁦-⁩﻿]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ء/g, '')
    .replace(/ک/g, 'ك')
    .replace(/ی/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function kaWords(text: string): string[] {
  if (!text) return [];
  return kaFold(text)
    .split(ARABIC_SPLIT)
    .filter(Boolean);
}

const AL = 'ال';

export function kaVariants(word: string): string[] {
  if (word.startsWith(AL) && Array.from(word).length - 2 >= 3) return [word, word.slice(2)];
  return [word];
}

const SKELETON_MAP: Record<string, string> = {
  'ب': 'b',
  'ت': 't', 'ط': 't', 'ث': 't',
  'ج': 'j',
  'ح': 'h', 'ه': 'h',
  'خ': 'kh',
  'د': 'd', 'ض': 'd', 'ذ': 'd',
  'ر': 'r',
  'ز': 'z', 'ظ': 'z',
  'س': 's', 'ص': 's',
  'ش': 'sh',
  'غ': 'g',
  'ف': 'f',
  'ق': 'k', 'ك': 'k',
  'ل': 'l',
  'م': 'm',
  'ن': 'n',
  'ع': '',
};

export function arabicToSkeleton(word: string): string {
  const chars = Array.from(kaFold(word));
  let out = '';
  chars.forEach((ch, i) => {
    if (ch === 'ا') return;
    if (ch === 'و') {
      if (i === 0) out += 'w';
      return;
    }
    if (ch === 'ي') {
      if (i === 0) out += 'y';
      return;
    }
    const mapped = SKELETON_MAP[ch];
    if (mapped !== undefined) out += mapped;
  });
  out = out.replace(/h$/, '');
  return consonantUnits(out) >= 2 ? out : '';
}

export function editDistanceWithin(a: string, b: string, max: number): boolean {
  if (a === b) return true;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > max) return false;
  let prev2: number[] = new Array(lb + 1).fill(0);
  let prev: number[] = Array.from({ length: lb + 1 }, (_, j) => j);
  for (let i = 1; i <= la; i++) {
    const cur: number[] = new Array(lb + 1);
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return false;
    prev2 = prev;
    prev = cur;
  }
  return prev[lb] <= max;
}
