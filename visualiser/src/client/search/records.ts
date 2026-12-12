import type { Model, Person } from '../../shared/model';
import type { ArabicSpelling, SearchRecord } from '../../shared/search/types';

function arabicOf(p: Person | undefined): ArabicSpelling[] {
  if (!p?.name.ar) return [];
  return [{ text: p.name.ar, draft: p.name.arStatus === 'draft' }];
}

const present = (xs: (string | undefined)[]): string[] => xs.filter((x): x is string => !!x && !!x.trim());

export function toRecords(model: Model): SearchRecord[] {
  const byId = new Map(model.people.map((p) => [p.id, p]));
  const unionById = new Map(model.unions.map((u) => [u.id, u]));
  const familyOrder = new Map(model.families.map((f, i) => [f.id, i]));
  const familyById = new Map(model.families.map((f) => [f.id, f]));
  const sheetOrder = new Map(model.people.map((p, i) => [p.id, p.cell?.row ?? i]));

  const records = model.people.map((p) => {
    const father = p.parentId ? byId.get(p.parentId) : undefined;
    const grandfather = father?.parentId ? byId.get(father.parentId) : undefined;
    const family = familyById.get(p.familyId);
    const spouses: string[] = [];
    for (const uid of p.unionIds ?? []) {
      const u = unionById.get(uid);
      if (!u) continue;
      if (u.personId === p.id) {
        const partner = u.partnerId ? byId.get(u.partnerId) : undefined;
        spouses.push(...present([partner?.name.primary ?? u.partnerName, partner?.name.ar ?? u.partnerNameAr]));
      } else {
        const other = byId.get(u.personId);
        spouses.push(...present([other?.name.primary, other?.name.ar]));
      }
    }
    const notes = present([...(p.noteLines ?? []).map((n) => n.text), ...(p.annotations ?? []), p.death?.context]);
    const rec: SearchRecord = {
      key: p.id,
      fields: {
        given: p.unnamed ? '' : p.name.primary ?? '',
        alternates: present(p.name.alternates ?? []),
        arabic: arabicOf(p),
        father: father?.name.primary || undefined,
        grandfather: grandfather?.name.primary || undefined,
        fatherAr: arabicOf(father),
        grandfatherAr: arabicOf(grandfather),
        family: present([family?.title, family?.titleAr]),
        anchors: present(p.anchors ?? []),
        spouses,
        birthYear: p.birth?.year,
        birthApprox: p.birth?.approx || undefined,
        deathYear: p.death?.year,
        register: present([p.birth?.registerEntry, p.death?.registerEntry]),
        emigration: present([p.emigration?.text, p.emigration?.country]),
        notes,
      },
      order: { family: familyOrder.get(p.familyId) ?? 0, generation: p.generation, sheet: sheetOrder.get(p.id) ?? 0 },
    };
    return rec;
  });
  return records.sort((a, b) => a.order.family - b.order.family || a.order.generation - b.order.generation || a.order.sheet - b.order.sheet);
}
