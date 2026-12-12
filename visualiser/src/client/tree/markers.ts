import type { Person } from '../../shared/model';


export type SymbolKind = 'square' | 'circle' | 'diamond';

export interface SymbolSpec {
  kind: SymbolKind;
  filled: boolean;
  dotted: boolean;
  bar: boolean;
}

export function symbolFor(p: Person): SymbolSpec {
  const kind: SymbolKind = p.sex === 'M' ? 'square' : p.sex === 'F' ? 'circle' : 'diamond';
  const dotted = !!p.unnamed;
  return { kind, filled: kind !== 'diamond' && !dotted, dotted, bar: !!p.role };
}

export function shapePath(kind: SymbolKind, cx: number, cy: number, s = 10): string {
  const h = s / 2;
  switch (kind) {
    case 'square':
      return `M${cx - h},${cy - h}h${s}v${s}h${-s}Z`;
    case 'circle':
      return `M${cx - h},${cy}a${h},${h} 0 1,0 ${s},0a${h},${h} 0 1,0 ${-s},0Z`;
    case 'diamond': {
      const d = h + 1;
      return `M${cx},${cy - d}L${cx + d},${cy}L${cx},${cy + d}L${cx - d},${cy}Z`;
    }
  }
}

export function barPath(cx: number, cy: number, s = 10): string {
  return `M${cx - s / 2},${cy - s / 2 - 3}h${s}`;
}

export function symbolLabel(p: Person, t: { man: string; woman: string; sexUnknown: string; priest: string; nun: string }): string {
  if (p.role === 'priest') return t.priest;
  if (p.role === 'nun') return t.nun;
  return p.sex === 'M' ? t.man : p.sex === 'F' ? t.woman : t.sexUnknown;
}
