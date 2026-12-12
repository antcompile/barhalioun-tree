import { isArabic, k1Words, kaWords } from './keys';

export interface FoldedWord {
  key: string;
  arabic: boolean;
}

export function foldWords(text: string | undefined): FoldedWord[] {
  if (!text) return [];
  const out: FoldedWord[] = [];
  for (const chunk of text.split(/\s+/)) {
    if (!chunk) continue;
    if (isArabic(chunk)) for (const w of kaWords(chunk)) out.push({ key: w, arabic: isArabic(w) });
    else for (const w of k1Words(chunk)) out.push({ key: w, arabic: false });
  }
  return out;
}

const AL = 'ال';

export function withoutAl(word: string): string {
  return word.startsWith(AL) && Array.from(word).length - 2 >= 3 ? word.slice(2) : word;
}
