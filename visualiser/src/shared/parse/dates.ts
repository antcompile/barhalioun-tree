import type { DateInfo, DeathInfo } from '../model';

const TOKEN = /(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})|(\d{4})(?:\s*\/\s*(\d{1,4}))?(\s*\?)?|(\?+)/g;

interface Token {
  raw: string;
  index: number;
  year?: number;
  month?: number;
  day?: number;
  registerEntry?: string;
  approx?: boolean;
  unknownMark?: boolean;
}

function tokens(value: string, currentYear: number): Token[] {
  const out: Token[] = [];
  TOKEN.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TOKEN.exec(value))) {
    if (m[3]) {
      const day = Number(m[1]);
      const month = Number(m[2]);
      const year = Number(m[3]);
      if (day >= 1 && day <= 31 && month >= 1 && month <= 12 && year >= 1700 && year <= currentYear)
        out.push({ raw: m[0], index: m.index, day, month, year });
    } else if (m[4]) {
      const year = Number(m[4]);
      if (year < 1700 || year > currentYear) continue;
      const before = value[m.index - 1];
      if (before && /[0-9A-Za-z]/.test(before)) continue;
      out.push({ raw: m[0], index: m.index, year, registerEntry: m[5], approx: !!m[6] });
    } else if (m[7]) {
      out.push({ raw: m[0], index: m.index, unknownMark: true });
    }
  }
  return out;
}

export interface ParsedDate {
  info?: DateInfo;
  unparsedDigits: boolean;
}

export function parseDateValue(value: string, currentYear: number): ParsedDate {
  const text = value.trim();
  if (!text) return { unparsedDigits: false };
  const toks = tokens(text, currentYear);
  const dated = toks.filter((t) => t.year !== undefined);
  const info: DateInfo = { text };
  const main = dated[0];
  if (main) {
    info.year = main.year;
    if (main.month) info.month = main.month;
    if (main.day) info.day = main.day;
    if (main.approx) info.approx = true;
    if (main.registerEntry) {
      info.registerEntry = main.registerEntry;
      info.text = (text.slice(0, main.index) + main.raw.replace(/\s*\/\s*\d{1,4}/, '') + text.slice(main.index + main.raw.length)).trim();
    }
    const others = dated.slice(1).map((t) => t.raw.trim());
    if (others.length) info.alternatives = others;
  } else if (toks.some((t) => t.unknownMark)) {
    info.approx = true;
  }
  const unparsedDigits = !main && /\d/.test(text);
  return { info, unparsedDigits };
}

const YOUNG = /\b(young|baby|kid|kids|child|infant)\b/i;
const SINGLE = /\bsingle\b/i;
const WAR = /\b(ww\s?[12]|wwi{1,2})\b/i;

export function parseDeath(value: string, currentYear: number): { info?: DeathInfo; unparsedDigits: boolean } {
  const { info, unparsedDigits } = parseDateValue(value, currentYear);
  if (!info) return { unparsedDigits };
  const death: DeathInfo = { ...info };
  if (YOUNG.test(value)) death.diedYoung = true;
  if (SINGLE.test(value)) death.diedUnmarried = true;
  const war = WAR.exec(value);
  if (war) death.context = war[1].replace(/\s/g, '').toUpperCase().replace('WWII', 'WW2').replace('WWI', 'WW1');
  const digitsOutsideWar = /\d/.test(value.replace(/\bww\s?[12]\b/gi, ''));
  return { info: death, unparsedDigits: unparsedDigits && digitsOutsideWar };
}
