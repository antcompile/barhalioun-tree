export interface SanitiseOptions {
  mode?: 'display' | 'search';
  name?: boolean;
  lookalikes?: boolean;
}

type Mode = 'display' | 'search';

const ARABIC_SCRIPT = /[\p{Script=Arabic}]/u;
const ARABIC_EXT = /[\p{Script_Extensions=Arabic}]/u;
const LETTER_OR_MARK = /[\p{L}\p{M}]/u;
const RTL_LETTER = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u;
const ANY_LETTER = /\p{L}/u;

function isArabicLetter(ch: string | undefined): boolean {
  if (!ch) return false;
  return LETTER_OR_MARK.test(ch) && (ARABIC_SCRIPT.test(ch) || ARABIC_EXT.test(ch));
}

function hasBothDirections(s: string): boolean {
  let rtl = false;
  let ltr = false;
  for (const ch of s) {
    if (!ANY_LETTER.test(ch)) continue;
    if (RTL_LETTER.test(ch)) rtl = true;
    else ltr = true;
    if (rtl && ltr) return true;
  }
  return false;
}

function nfkc(s: string): string {
  return s.normalize('NFKC').replace(/⁄/g, '/');
}

const HIDDEN = /[​⁠﻿­]/g;
const CONTROLS_EXCEPT_LF_TAB = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;
const BIDI_CONTROLS = /[‪-‮⁦-⁩]/g;
const BIDI_MARKS = /[‎‏؜]/g;
const isJoiner = (ch: string | undefined) => ch === '‌' || ch === '‍';

function keepJoinersBetweenArabicLetters(t: string, mode: Mode): string {
  if (!/[‌‍]/.test(t)) return t;
  const chars = Array.from(t);
  const out: string[] = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (!isJoiner(ch)) {
      out.push(ch);
      continue;
    }
    let before = i - 1;
    while (before >= 0 && isJoiner(chars[before])) before--;
    let after = i + 1;
    while (after < chars.length && isJoiner(chars[after])) after++;
    if (mode === 'display' && isArabicLetter(chars[before]) && isArabicLetter(chars[after])) out.push(ch);
  }
  return out.join('');
}

function removeHidden(s: string, mode: Mode): string {
  let t = s
    .replace(/\r\n?/g, '\n')
    .replace(HIDDEN, '')
    .replace(CONTROLS_EXCEPT_LF_TAB, '')
    .replace(BIDI_CONTROLS, '');
  t = keepJoinersBetweenArabicLetters(t, mode);
  const keepMarks = mode === 'display' && hasBothDirections(t);
  if (!keepMarks) t = t.replace(BIDI_MARKS, '');
  return t;
}

function regularSpaces(s: string): string {
  return s.replace(/[   -  　 ]/g, ' ');
}

function dashesToHyphen(s: string, mode: Mode): string {
  const t = s.replace(/[‐‑‒–—―−﹘﹣－]/g, '-');
  return mode === 'search' ? t.replace(/ـ/g, '') : t;
}

function straightQuotes(s: string): string {
  return s.replace(/[‘’‚‛′]/g, "'").replace(/[“”„‟″]/g, '"');
}

function threeDots(s: string): string {
  return s.replace(/…/g, '...');
}

function removeAsterisks(s: string): string {
  return s.replace(/[*＊﹡∗]/g, '');
}

function stripHeadingMarkers(s: string): string {
  let prev: string;
  let t = s;
  do {
    prev = t;
    t = t.replace(/^([ \t]*)(?:#{1,6} +)+/gm, '$1');
  } while (t !== prev);
  return t;
}

function westernDigits(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

function trimTrailing(s: string, name: boolean): string {
  let t = s.replace(/[ \t]+$/gm, '').replace(/[ \t\n]+$/, '');
  if (name) t = t.replace(/^[ \t\n]+/, '');
  return t;
}

const LOOKALIKES: Record<string, string> = {
  'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x',
  'і': 'i', 'ј': 'j', 'ѕ': 's', 'һ': 'h', 'ԁ': 'd',
  'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O',
  'Р': 'P', 'С': 'C', 'Т': 'T', 'Х': 'X', 'І': 'I', 'Ј': 'J', 'Ѕ': 'S',
  'Α': 'A', 'Β': 'B', 'Ε': 'E', 'Ζ': 'Z', 'Η': 'H', 'Ι': 'I', 'Κ': 'K',
  'Μ': 'M', 'Ν': 'N', 'Ο': 'O', 'Ρ': 'P', 'Τ': 'T', 'Υ': 'Y', 'Χ': 'X',
  'ο': 'o', 'ι': 'i', 'κ': 'k', 'ρ': 'p', 'υ': 'u', 'ν': 'v',
};

function latinLookalikes(s: string): string {
  return s.replace(/[Ͱ-ϿЀ-ԯ]/g, (ch) => LOOKALIKES[ch] ?? ch);
}

export function sanitiseForParse(s: string | null | undefined): string {
  if (!s) return '';
  return regularSpaces(removeHidden(nfkc(s), 'display'));
}

function stepsOneToSix(s: string, mode: Mode): string {
  let t = nfkc(s);
  t = removeHidden(t, mode);
  t = regularSpaces(t);
  t = dashesToHyphen(t, mode);
  t = straightQuotes(t);
  return threeDots(t);
}

export function sanitise(s: string | null | undefined, opts: SanitiseOptions = {}): string {
  if (!s) return '';
  const mode = opts.mode ?? 'display';
  const name = !!opts.name;
  let t = stepsOneToSix(s, mode);
  t = removeAsterisks(t);
  t = stripHeadingMarkers(t);
  t = westernDigits(t);
  t = trimTrailing(t, name);
  if (opts.lookalikes) t = latinLookalikes(t);
  const settled = removeHidden(nfkc(t), mode);
  return settled === t ? t : trimTrailing(settled, name);
}

export function removedMarkup(s: string | null | undefined): boolean {
  if (!s) return false;
  const t = stepsOneToSix(s, 'display');
  return stripHeadingMarkers(removeAsterisks(t)) !== t;
}
