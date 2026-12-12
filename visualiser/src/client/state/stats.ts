import type { Model, Person } from '../../shared/model';

export interface Stats {
  total: number;
  perFamily: { familyId: string; count: number }[];
  perGeneration: { generation: number; count: number }[];
  perSex: { M: number; F: number; U: number; priest: number; nun: number };
  birthsPerDecade: { decade: number; count: number }[];
  knownBirthYear: number;
  commonNames: { name: string; count: number }[];
  marriages: { a: string; b: string; count: number }[];
  generationGrid: Map<string, Map<number, string[]>>;
}

export function givenName(p: Person): string | null {
  if (p.unnamed) return null;
  const first = (p.name.primary ?? '').trim().split(/[\s/(),]+/)[0] ?? '';
  if (!first || /^\?+$/.test(first) || /^\d/.test(first)) return null;
  return first[0].toLocaleUpperCase('en') + first.slice(1).toLocaleLowerCase('en');
}

export function computeStats(model: Model, topNames = 15): Stats {
  const fam = new Map<string, number>();
  const gen = new Map<number, number>();
  const sex = { M: 0, F: 0, U: 0, priest: 0, nun: 0 };
  const decades = new Map<number, number>();
  const names = new Map<string, number>();
  const grid = new Map<string, Map<number, string[]>>();
  let known = 0;
  for (const p of model.people) {
    fam.set(p.familyId, (fam.get(p.familyId) ?? 0) + 1);
    gen.set(p.generation, (gen.get(p.generation) ?? 0) + 1);
    sex[p.sex]++;
    if (p.role) sex[p.role]++;
    const y = p.birth?.year;
    if (y !== undefined) {
      known++;
      const d = Math.floor(y / 10) * 10;
      decades.set(d, (decades.get(d) ?? 0) + 1);
    }
    const g = givenName(p);
    if (g) names.set(g, (names.get(g) ?? 0) + 1);
    let row = grid.get(p.familyId);
    if (!row) grid.set(p.familyId, (row = new Map()));
    const cell = row.get(p.generation);
    if (cell) cell.push(p.id);
    else row.set(p.generation, [p.id]);
  }
  const byId = new Map(model.people.map((p) => [p.id, p]));
  const order = new Map(model.families.map((f, i) => [f.id, i]));
  const pairs = new Map<string, { a: string; b: string; count: number }>();
  const seen = new Set<string>();
  for (const u of model.unions) {
    if (!u.partnerId) continue;
    const key = [u.personId, u.partnerId].sort().join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    const fa = byId.get(u.personId)?.familyId;
    const fb = byId.get(u.partnerId)?.familyId;
    if (!fa || !fb) continue;
    const [a, b] = (order.get(fa) ?? 0) <= (order.get(fb) ?? 0) ? [fa, fb] : [fb, fa];
    const k = `${a}|${b}`;
    const cur = pairs.get(k) ?? { a, b, count: 0 };
    cur.count++;
    pairs.set(k, cur);
  }
  return {
    total: model.people.length,
    perFamily: model.families.map((f) => ({ familyId: f.id, count: fam.get(f.id) ?? 0 })),
    perGeneration: [...gen.entries()].sort((a, b) => a[0] - b[0]).map(([generation, count]) => ({ generation, count })),
    perSex: sex,
    birthsPerDecade: [...decades.entries()].sort((a, b) => a[0] - b[0]).map(([decade, count]) => ({ decade, count })),
    knownBirthYear: known,
    commonNames: [...names.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en'))
      .slice(0, topNames)
      .map(([name, count]) => ({ name, count })),
    marriages: [...pairs.values()],
    generationGrid: grid,
  };
}

export interface CountryGroup {
  country: string;
  people: Person[];
}

export function diaspora(model: Model): { countries: CountryGroup[]; unmapped: { text: string; people: Person[] }[]; total: number } {
  const countries = new Map<string, Person[]>();
  const unmapped = new Map<string, Person[]>();
  let total = 0;
  for (const p of model.people) {
    if (!p.emigration) continue;
    total++;
    const c = p.emigration.country;
    const key = c || p.emigration.text.trim();
    const m = c ? countries : unmapped;
    const list = m.get(key) ?? [];
    list.push(p);
    m.set(key, list);
  }
  return {
    total,
    countries: [...countries.entries()]
      .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'en'))
      .map(([country, people]) => ({ country, people })),
    unmapped: [...unmapped.entries()].sort((a, b) => a[0].localeCompare(b[0], 'en')).map(([text, people]) => ({ text, people })),
  };
}
