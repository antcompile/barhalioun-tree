import type { NoteLine } from '../model';
import { sanitise, sanitiseForParse } from '../text/sanitise';

export interface SpouseLine {
  order?: number;
  text: string;
}

export interface ParsedNote {
  lines: NoteLine[];
  birth?: string;
  death?: string;
  spouses: SpouseLine[];
  emigration?: string;
  orNames: string[];
  unknownLines: string[];
}

const OR = /^Or(?=[\s:.]|$)/;
const SLASH = /^\//;
const BIRTH = /^B(?=[\s\d?:.]|$)/;
const SPOUSE = /^[Ss]\s*(\d)?(?=[\s:.\-]|$)/;
const EMIGRATION = /^E(?=[\s:.]|$)/;
const NOTE = /^N(?=[\s:.]|$)/;
const REGISTER = /^R(?=[\s:.\d]|$)/;
const DEATH = /^D(?=[\s:.]|$)/;
const STANDALONE_D = /(^|\s)D(?=[\s:.]|$)/;
const INLINE_BIRTH = /(^|\s)B\s*(?=[\d?])/;
const TWO_SPOUSES = /^1\s+(.+?)\s+2\s+(\D.*)$/;
const SECOND_SPOUSE = /^(.+?)\s+2\s+(\D.*)$/;

const stripLead = (s: string) => s.replace(/^[\s:.\-]+/, '').trim();

function splitBirthDeath(content: string): { birth: string; death?: string } {
  const m = STANDALONE_D.exec(content);
  if (!m) return { birth: content.trim() };
  const at = m.index + m[1].length;
  return { birth: content.slice(0, at).trim(), death: stripLead(content.slice(at + 1)) };
}

export function parseNote(rawNote: string | undefined): ParsedNote {
  const out: ParsedNote = { lines: [], spouses: [], orNames: [], unknownLines: [] };
  if (!rawNote) return out;
  const parseLines = sanitiseForParse(rawNote).split('\n');
  const displayLines = rawNote.replace(/\r\n?/g, '\n').split('\n');
  let continuing: 'spouse' | 'emigration' | 'note' | undefined;
  const emigrations: string[] = [];

  const push = (kind: NoteLine['kind'], line: string, contentPresent: boolean) => {
    if (!contentPresent) return;
    const text = sanitise(line);
    if (text) out.lines.push({ kind, text });
  };

  parseLines.forEach((rawLine, i) => {
    const line = rawLine.trim();
    const display = displayLines[i] ?? rawLine;
    if (!line) {
      continuing = undefined;
      return;
    }
    let m: RegExpExecArray | null;
    if (OR.test(line) || SLASH.test(line)) {
      const content = stripLead(line.replace(OR, '').replace(SLASH, ''));
      const ib = INLINE_BIRTH.exec(content);
      const names = ib ? content.slice(0, ib.index).trim() : content;
      if (names) out.orNames.push(names);
      if (ib && out.birth === undefined) {
        const bd = splitBirthDeath(content.slice(ib.index + ib[0].length));
        if (bd.birth) out.birth = bd.birth;
        if (bd.death && out.death === undefined) out.death = bd.death;
      }
      push('or', display, content.length > 0);
      continuing = undefined;
    } else if (BIRTH.test(line)) {
      const bd = splitBirthDeath(line.slice(1));
      if (bd.birth && out.birth === undefined) out.birth = bd.birth;
      if (bd.death && out.death === undefined) out.death = bd.death;
      push('birthDeath', display, !!(bd.birth || bd.death));
      continuing = undefined;
    } else if ((m = SPOUSE.exec(line))) {
      const content = stripLead(line.slice(m[0].length));
      const order = m[1] ? Number(m[1]) : undefined;
      const two = order === undefined ? TWO_SPOUSES.exec(content) : order === 1 ? SECOND_SPOUSE.exec(content) : null;
      if (two) {
        out.spouses.push({ order: 1, text: two[1].trim() }, { order: 2, text: two[2].trim() });
      } else if (content) {
        out.spouses.push({ order, text: content });
      }
      push('spouse', display, content.length > 0);
      continuing = 'spouse';
    } else if (EMIGRATION.test(line)) {
      const content = stripLead(line.slice(1));
      if (content) emigrations.push(content);
      push('emigration', display, content.length > 0);
      continuing = 'emigration';
    } else if (NOTE.test(line)) {
      const content = stripLead(line.slice(1));
      push('note', display, content.length > 0);
      continuing = 'note';
    } else if (REGISTER.test(line)) {
      push('register', display, stripLead(line.slice(1)).length > 0);
      continuing = undefined;
    } else if (DEATH.test(line)) {
      const content = stripLead(line.slice(1));
      if (content && out.death === undefined) out.death = content;
      push('birthDeath', display, content.length > 0);
      continuing = undefined;
    } else if (continuing) {
      if (continuing === 'spouse' && out.spouses.length) {
        const last = out.spouses[out.spouses.length - 1];
        last.text = `${last.text} ${line}`.trim();
      }
      if (continuing === 'emigration') emigrations.push(line);
      push(continuing, display, true);
    } else {
      out.unknownLines.push(sanitise(line));
      push('other', display, true);
    }
  });
  if (emigrations.length) out.emigration = sanitise(emigrations.join(' '));
  return out;
}
