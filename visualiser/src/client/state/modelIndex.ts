import type { Model, Person, Union } from '../../shared/model';
import { nameText, shownName, type NameMode } from '../tree/metrics';

export interface ModelIndex {
  model: Model;
  byId: Map<string, Person>;
  unionById: Map<string, Union>;
  descendants: Map<string, number>;
  familyOrder: Map<string, number>;
  ancestors(id: string): string[];
  unionsOf(id: string): Union[];
  spousesOf(id: string, mode?: NameMode): Spouse[];
  siblingsOf(id: string): Person[];
  displayName(p: Person | undefined): string;
}

export interface Spouse {
  union: Union;
  name: string;
  order: number;
  targetId?: string;
}

export function indexModel(model: Model): ModelIndex {
  const byId = new Map(model.people.map((p) => [p.id, p]));
  const unionById = new Map(model.unions.map((u) => [u.id, u]));
  const descendants = new Map<string, number>();
  const count = (id: string): number => {
    const cached = descendants.get(id);
    if (cached !== undefined) return cached;
    const p = byId.get(id);
    let n = 0;
    if (p) for (const c of p.childIds) n += 1 + count(c);
    descendants.set(id, n);
    return n;
  };
  for (const p of model.people) count(p.id);
  const familyOrder = new Map(model.families.map((f, i) => [f.id, i]));
  return {
    model,
    byId,
    unionById,
    descendants,
    familyOrder,
    ancestors(id) {
      const out: string[] = [];
      let cur = byId.get(id)?.parentId;
      while (cur) {
        out.push(cur);
        cur = byId.get(cur)?.parentId;
      }
      return out;
    },
    spousesOf(id, mode = 'latin') {
      const out: Spouse[] = [];
      for (const u of this.unionsOf(id)) {
        if (u.personId === id) {
          const partner = u.partnerId ? byId.get(u.partnerId) : undefined;
          const name = partner ? shownName(partner, mode) : mode !== 'latin' && u.partnerNameAr ? u.partnerNameAr : u.partnerName;
          out.push({ union: u, name, order: u.order, targetId: partner?.id });
        } else {
          const other = byId.get(u.personId);
          out.push({ union: u, name: other ? shownName(other, mode) : u.partnerName, order: 1, targetId: other?.id });
        }
      }
      return out;
    },
    siblingsOf(id) {
      const p = byId.get(id);
      if (!p?.parentId) {
        const fam = model.families.find((f) => f.id === p?.familyId);
        return (fam?.rootIds ?? []).filter((r) => r !== id).map((r) => byId.get(r)!).filter(Boolean);
      }
      return (byId.get(p.parentId)?.childIds ?? []).filter((c) => c !== id).map((c) => byId.get(c)!).filter(Boolean);
    },
    displayName(p) {
      if (!p) return '';
      return nameText(p);
    },
    unionsOf(id) {
      const p = byId.get(id);
      if (!p) return [];
      return p.unionIds.map((u) => unionById.get(u)).filter((u): u is Union => !!u).sort((a, b) => a.order - b.order);
    },
  };
}
