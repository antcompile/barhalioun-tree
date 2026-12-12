import type { NamedRangeRec } from '../grid';
import { parseRange } from '../a1';
import { k1Words, k2 } from '../search/keys';

export type LinkTarget =
  | { kind: 'namedRange'; range: NamedRangeRec; asUrl: boolean }
  | { kind: 'literal'; gid: number; r: number; c: number }
  | { kind: 'unknownRange'; name: string; asUrl: boolean }
  | { kind: 'external'; url: string }
  | { kind: 'none' };

export class NamedRanges {
  private readonly byKey = new Map<string, NamedRangeRec>();

  constructor(readonly all: NamedRangeRec[]) {
    for (const r of all) {
      for (const k of [r.id, r.name]) if (k && !this.byKey.has(k.toLowerCase())) this.byKey.set(k.toLowerCase(), r);
    }
  }

  find(nameOrId: string): NamedRangeRec | undefined {
    return this.byKey.get(nameOrId.trim().toLowerCase());
  }
}

export function readLink(link: string | undefined, ranges: NamedRanges): LinkTarget {
  if (!link) return { kind: 'none' };
  const raw = link.trim();
  const rangeId = /^#rangeid=(.+)$/i.exec(raw);
  if (rangeId) {
    const name = decodeURIComponent(rangeId[1]);
    const range = ranges.find(name);
    return range ? { kind: 'namedRange', range, asUrl: false } : { kind: 'unknownRange', name, asUrl: false };
  }
  const literal = /^#gid=(-?\d+)(?:&range=(.+))?$/i.exec(raw);
  if (literal) {
    const parsed = literal[2] ? parseRange(decodeURIComponent(literal[2])) : { r1: 1, c1: 1 };
    if (!parsed) return { kind: 'none' };
    return { kind: 'literal', gid: Number(literal[1]), r: parsed.r1, c: parsed.c1 };
  }
  const url = /^[a-z]+:\/\/([^/?#]+)/i.exec(raw);
  if (url) {
    const host = url[1].replace(/^www\./i, '');
    const range = ranges.find(host);
    if (range) return { kind: 'namedRange', range, asUrl: true };
    if (/^[A-Za-z]+(_[A-Za-z]+)+$/.test(host)) return { kind: 'unknownRange', name: host, asUrl: true };
    return { kind: 'external', url: raw };
  }
  return { kind: 'none' };
}

function wordKeys(text: string): { k1: Set<string>; k2: Set<string> } {
  const words = k1Words(text);
  return { k1: new Set(words), k2: new Set(words.map(k2)) };
}

export function nameAppearsIn(name: string, text: string): boolean {
  const needle = k1Words(name);
  if (!needle.length) return false;
  const hay = wordKeys(text);
  return needle.every((w) => hay.k1.has(w) || hay.k2.has(k2(w)));
}

export function firstTwoNameTokens(text: string): [string, string] | undefined {
  const words = k1Words(text.replace(/_/g, ' '));
  return words.length >= 2 ? [words[0], words[1]] : undefined;
}

export function sameWord(a: string, b: string): boolean {
  return a === b || k2(a) === k2(b);
}
