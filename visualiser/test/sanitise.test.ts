import { existsSync, readFileSync } from 'node:fs';
import { sanitise, sanitiseForParse, removedMarkup } from '../src/shared/text/sanitise';
import cases from '../src/shared/text/sanitise.cases.json';

interface Case {
  id: string;
  test: number;
  input: string;
  expected: string;
  mode?: 'display' | 'search';
  name?: boolean;
  lookalikes?: boolean;
}

describe('sanitise cases', () => {
  for (const c of cases as Case[]) {
    const opts = { mode: c.mode, name: c.name, lookalikes: c.lookalikes };
    it(`${c.test} ${c.id}`, () => {
      expect(sanitise(c.input, opts)).toBe(c.expected);
      expect(sanitise(c.expected, opts)).toBe(c.expected);
    });
  }
});

describe('sanitiseForParse', () => {
  it('turns a non-breaking space after a letter into a space', () => {
    expect(sanitiseForParse('B 1900  D Young')).toBe('B 1900  D Young');
  });
  it('removes a zero-width space before a letter', () => {
    expect(sanitiseForParse('​B 1900\n​S Mary')).toBe('B 1900\nS Mary');
  });
  it('keeps dashes and asterisks for the parser', () => {
    expect(sanitiseForParse('N a—b*')).toBe('N a—b*');
  });
});

describe('removedMarkup', () => {
  it('reports asterisks and heading markers only', () => {
    expect(removedMarkup('a*b')).toBe(true);
    expect(removedMarkup('# x')).toBe(true);
    expect(removedMarkup('#12')).toBe(false);
    expect(removedMarkup('a—b')).toBe(false);
    expect(removedMarkup('')).toBe(false);
  });
});

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

const POOL = [
  'a', 'B', ' ', '\n', '\t', '*', '#', '# ', '## ', '1', '١', '۵', 'م', 'ح', 'أ',
  'ـ', '​', '‌', '‍', '‎', '‏', '؜', '‮', '⁦', ' ', ' ',
  '—', '–', '’', '“', '…', 'ﬁ', 'ﻻ', '­', '﻿', 'é', '́',
  'а', '½', '\r', '\u0007', '＊', '٭', 'ʿ',
];

describe('idempotence', () => {
  it('holds on 5,000 random strings in every mode', () => {
    const rnd = seeded(42);
    for (let n = 0; n < 5000; n++) {
      let s = '';
      const len = 1 + Math.floor(rnd() * 14);
      for (let i = 0; i < len; i++) s += POOL[Math.floor(rnd() * POOL.length)];
      for (const opts of [{}, { mode: 'search' as const }, { name: true }, { lookalikes: true }]) {
        const once = sanitise(s, opts);
        expect(sanitise(once, opts), JSON.stringify({ s, opts })).toBe(once);
      }
    }
  });

  const pseudo = new URL('./fixtures/pseudo/snapshot.json', import.meta.url);
  it.skipIf(!existsSync(pseudo))('holds on every value and note of the pseudonymised fixture', () => {
    const snap = JSON.parse(readFileSync(pseudo, 'utf8')) as { sheets: { cells: { v?: string; note?: string }[] }[] };
    for (const sh of snap.sheets)
      for (const c of sh.cells)
        for (const t of [c.v, c.note]) {
          if (!t) continue;
          const once = sanitise(t);
          expect(sanitise(once)).toBe(once);
        }
  });
});
