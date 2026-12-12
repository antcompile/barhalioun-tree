export function colToLetters(col: number): string {
  if (!Number.isInteger(col) || col < 1) throw new RangeError(`bad column ${col}`);
  let s = '';
  let n = col;
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export function lettersToCol(letters: string): number {
  const up = letters.toUpperCase();
  if (!/^[A-Z]+$/.test(up)) throw new RangeError(`bad column letters ${letters}`);
  let n = 0;
  for (let i = 0; i < up.length; i++) n = n * 26 + (up.charCodeAt(i) - 64);
  return n;
}

export function toA1(r: number, c: number): string {
  return `${colToLetters(c)}${r}`;
}

export function rangeToA1(r1: number, c1: number, r2: number, c2: number): string {
  return r1 === r2 && c1 === c2 ? toA1(r1, c1) : `${toA1(r1, c1)}:${toA1(r2, c2)}`;
}

export interface CellRef {
  r: number;
  c: number;
}

export function parseA1(ref: string): CellRef | undefined {
  const m = /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(ref.trim());
  if (!m) return undefined;
  const r = Number(m[2]);
  if (r < 1) return undefined;
  return { r, c: lettersToCol(m[1]) };
}

export interface RangeRef {
  unquotedSheetTitle?: string;
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

export function parseRange(ref: string): RangeRef | undefined {
  let s = ref.trim();
  let unquotedSheetTitle: string | undefined;
  const bang = s.lastIndexOf('!');
  if (bang >= 0) {
    let t = s.slice(0, bang);
    s = s.slice(bang + 1);
    const quoted = t.startsWith("'") && t.endsWith("'") && t.length >= 2;
    if (quoted) t = t.slice(1, -1).replace(/''/g, "'");
    unquotedSheetTitle = t;
  }
  const parts = s.split(':');
  if (parts.length > 2) return undefined;
  const a = parseA1(parts[0]);
  if (!a) return undefined;
  const b = parts.length === 2 ? parseA1(parts[1]) : a;
  if (!b) return undefined;
  return {
    unquotedSheetTitle,
    r1: Math.min(a.r, b.r),
    c1: Math.min(a.c, b.c),
    r2: Math.max(a.r, b.r),
    c2: Math.max(a.c, b.c),
  };
}
