import type { Person } from '../../shared/model';
import type { ModelIndex } from '../state/modelIndex';
import type { Filters, TreeFilters } from '../state/store';

export type FilterKey = keyof Filters;

export function passes(p: Person, f: Filters, skip?: FilterKey): boolean {
  if (skip !== 'family' && f.family && p.familyId !== f.family) return false;
  if (skip !== 'generation' && f.generation !== undefined && p.generation !== f.generation) return false;
  if (skip !== 'sex' && f.sex && p.sex !== f.sex) return false;
  if (skip !== 'deceased' && f.deceased && (f.deceased === 'yes') !== !!(p.deceased || p.death)) return false;
  if (skip !== 'country' && f.country && p.emigration?.country !== f.country) return false;
  return true;
}

export function applyFilters(ids: string[], index: ModelIndex, f: Filters): string[] {
  return ids.filter((id) => {
    const p = index.byId.get(id);
    return !!p && passes(p, f);
  });
}

export interface Facets {
  family: Map<string, number>;
  generation: Map<number, number>;
  sex: Map<string, number>;
  deceased: Map<string, number>;
  country: Map<string, number>;
}

const bump = <K>(m: Map<K, number>, k: K) => m.set(k, (m.get(k) ?? 0) + 1);

export function facets(ids: string[], index: ModelIndex, f: Filters): Facets {
  const out: Facets = { family: new Map(), generation: new Map(), sex: new Map(), deceased: new Map(), country: new Map() };
  for (const id of ids) {
    const p = index.byId.get(id);
    if (!p) continue;
    if (passes(p, f, 'family')) bump(out.family, p.familyId);
    if (passes(p, f, 'generation')) bump(out.generation, p.generation);
    if (passes(p, f, 'sex')) bump(out.sex, p.sex);
    if (passes(p, f, 'deceased')) bump(out.deceased, p.deceased || p.death ? 'yes' : 'no');
    if (passes(p, f, 'country') && p.emigration?.country) bump(out.country, p.emigration.country);
  }
  return out;
}

export function activeFilterCount(f: Filters): number {
  return Object.values(f).filter((v) => v !== undefined && v !== '').length;
}

export function passesTree(p: Person, f: TreeFilters): boolean {
  if (!passes(p, f)) return false;
  if (f.role === 'none' && p.role) return false;
  if ((f.role === 'priest' || f.role === 'nun') && p.role !== f.role) return false;
  if (f.from !== undefined || f.to !== undefined) {
    const y = p.birth?.year;
    if (y === undefined) return false;
    if (f.from !== undefined && y < f.from) return false;
    if (f.to !== undefined && y > f.to) return false;
  }
  return true;
}

export function treeFilterCount(f: TreeFilters): number {
  return Object.values(f).filter((v) => v !== undefined && v !== '').length;
}
