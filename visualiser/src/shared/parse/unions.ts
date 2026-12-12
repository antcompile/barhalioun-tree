import { sanitise } from '../text/sanitise';
import type { SpouseLine } from './note';

export interface SpouseEntry {
  order: number;
  name: string;
  rangeStyleName?: string;
  origin?: string;
  birthYear?: number;
  comment?: string;
}

const COMMENT_START = /(?:^|\s)(?=(?:no\s+(?:offspring|kids?|children|child)|\d+\s*(?:kids?|children|child|babies|baby|sons?|daughters?|boys?|girls?)\b|with\b|and\b|from\b|had\b|has\b|divorced\b|died\b|[,;]|-\s))/i;
const COMMENTISH_BRACKET = /\d|\b(kids?|children|child|offspring|baby|babies|died|divorced)\b/i;
const TRAILING_YEAR = /(?:^|[\s)])((?:1[7-9]|20)\d\d)\s*\??\s*$/;
const RANGE_STYLE = /^[A-Za-z]+(?:_[A-Za-z]+){1,5}$/;

export function parseSpouseEntry(line: SpouseLine, fallbackOrder: number): SpouseEntry {
  let text = sanitise(line.text).replace(/\s+/g, ' ').trim();
  const entry: SpouseEntry = { order: line.order ?? fallbackOrder, name: '' };
  const comments: string[] = [];

  const bracket = /\(([^)]*)\)?/.exec(text);
  let afterBracket = '';
  if (bracket) {
    const inside = bracket[1].trim();
    if (inside) {
      if (COMMENTISH_BRACKET.test(inside)) comments.push(inside);
      else entry.origin = inside;
    }
    afterBracket = text.slice(bracket.index + bracket[0].length).trim();
    text = text.slice(0, bracket.index).trim();
  }

  const yearIn = (s: string) => {
    const y = TRAILING_YEAR.exec(s);
    if (!y) return s;
    entry.birthYear = Number(y[1]);
    return s.slice(0, y.index).trim();
  };

  if (afterBracket) {
    const rest = yearIn(afterBracket);
    if (rest) comments.push(rest);
  }

  const cut = COMMENT_START.exec(text);
  if (cut && cut.index > 0) {
    comments.unshift(text.slice(cut.index).trim().replace(/^[,;\-]\s*/, ''));
    text = text.slice(0, cut.index).trim();
  }
  text = yearIn(text);

  if (RANGE_STYLE.test(text)) {
    entry.rangeStyleName = text;
    text = text.replace(/_/g, ' ');
  }
  entry.name = text;
  const comment = comments.filter(Boolean).join('; ');
  if (comment) entry.comment = comment;
  return entry;
}

export function parseSpouseEntries(lines: SpouseLine[]): SpouseEntry[] {
  const out: SpouseEntry[] = [];
  const used = new Set<number>();
  lines.forEach((l, i) => {
    let e = parseSpouseEntry(l, i + 1);
    while (used.has(e.order)) e = { ...e, order: e.order + 1 };
    used.add(e.order);
    if (e.name || e.comment || e.origin) out.push(e);
  });
  return out.sort((a, b) => a.order - b.order);
}
