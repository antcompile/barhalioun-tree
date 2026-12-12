import data from './countries.json';
import { foldWords, withoutAl } from './tokens';

export interface Country {
  id: string;
  en: string;
  fr: string;
  ar: string;
  aliases: string[];
}

export const COUNTRIES: Country[] = data as Country[];

interface AliasEntry {
  country: Country;
  words: string[];
  length: number;
}

const norm = (w: string) => withoutAl(w);

const ALIASES: AliasEntry[] = COUNTRIES.flatMap((country) =>
  countryNames(country).map((name) => {
    const words = foldWords(name).map((w) => norm(w.key));
    return { country, words, length: words.join(' ').length };
  }),
).filter((a) => a.words.length > 0);

export function countrySearchNames(c: Country): string[] {
  return [c.en, c.fr, c.ar, c.id];
}

export function countryNames(c: Country): string[] {
  return [c.en, c.fr, c.ar, ...c.aliases];
}

function findSequence(haystack: string[], needle: string[]): number {
  outer: for (let i = 0; i + needle.length <= haystack.length; i++) {
    for (let j = 0; j < needle.length; j++) if (haystack[i + j] !== needle[j]) continue outer;
    return i;
  }
  return -1;
}

export function countryOf(text: string | undefined): Country | undefined {
  const words = foldWords(text).map((w) => norm(w.key));
  if (!words.length) return undefined;
  let best: { entry: AliasEntry; pos: number } | undefined;
  for (const entry of ALIASES) {
    const pos = findSequence(words, entry.words);
    if (pos < 0) continue;
    if (!best || entry.length > best.entry.length || (entry.length === best.entry.length && pos < best.pos))
      best = { entry, pos };
  }
  return best?.entry.country;
}
