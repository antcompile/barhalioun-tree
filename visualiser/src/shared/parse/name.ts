import { sanitise } from '../text/sanitise';

export interface ParsedName {
  primary: string;
  alternates: string[];
  unnamed: boolean;
  unknown: boolean;
  trailingYear?: number;
}

const TRAILING_YEAR = /\s+(1[7-9]\d\d|20\d\d)\s*$/;
const UNKNOWN = /^\?+$/;

export function splitNameParts(value: string): string[] {
  return value
    .split(/[\/\n]/)
    .map((p) => sanitise(p, { name: true }).trim())
    .filter((p) => p.length > 0);
}

export function parseName(rawValue: string | undefined, currentYear: number): ParsedName {
  const parts = splitNameParts(rawValue ?? '');
  if (!parts.length) return { primary: '', alternates: [], unnamed: true, unknown: false };
  let primary = parts[0];
  let trailingYear: number | undefined;
  const m = TRAILING_YEAR.exec(primary);
  if (m && Number(m[1]) <= currentYear) {
    trailingYear = Number(m[1]);
    primary = primary.slice(0, m.index).trim();
  }
  const alternates = parts.slice(1).filter((a) => a !== primary);
  return { primary, alternates, unnamed: false, unknown: UNKNOWN.test(primary), trailingYear };
}

export function splitOrNames(text: string): string[] {
  return text
    .split(/\/|\bOr\b/)
    .map((p) => sanitise(p, { name: true }).trim())
    .filter((p) => p.length > 0);
}
