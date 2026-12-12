import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Family, Model, Person, Union } from '../src/shared/model';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(here, '../test/fixtures/synthetic/demo-model.json');

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261212);
const pick = <T>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];
const SYL = ['ka', 'ri', 'mo', 'sa', 'li', 'na', 'te', 'ro', 'da', 'vi', 'lu', 'ne', 'fa', 'zo', 'be', 'to', 'mi', 'ra', 'go', 'si', 'el', 'an', 'or', 'ul'];

function makeName(): string {
  const n = rand() < 0.6 ? 2 : 3;
  let s = '';
  for (let i = 0; i < n; i++) s += pick(SYL);
  return s[0].toUpperCase() + s.slice(1);
}

const given = Array.from({ length: 160 }, makeName);
const countries = ['Australia', 'Sydney AU', 'Argentina', 'Canada', 'USA', 'France', 'Brazil'];

let idSeq = 0;
const newId = () => 'p' + (++idSeq).toString(32).padStart(7, '0');

const people: Person[] = [];
const unions: Union[] = [];
const families: Family[] = [];

function makeFamily(gid: number, title: string, perGeneration: number[], baseYear: number) {
  const familyId = 'f' + gid;
  const gens: Person[][] = [];
  for (let g = 0; g < perGeneration.length; g++) {
    const row: Person[] = [];
    for (let i = 0; i < perGeneration[g]; i++) {
      const sex = rand() < 0.5 ? 'M' : 'F';
      const unnamed = g > 2 && rand() < 0.01;
      const year = baseYear + g * 28 + Math.floor(rand() * 24) - 6;
      const p: Person = {
        id: newId(),
        key: '',
        familyId,
        name: { primary: unnamed ? '' : pick(given), alternates: rand() < 0.07 ? [pick(given)] : [], folded: '' },
        sex,
        childIds: [],
        generation: g,
        unionIds: [],
        unnamed: unnamed || undefined,
      };
      p.name.folded = p.name.primary.toLowerCase();
      if (rand() < 0.65) p.birth = { text: String(year), year, approx: rand() < 0.05 || undefined };
      if (year < 1940 && rand() < 0.5) {
        const dy = year + 40 + Math.floor(rand() * 45);
        p.deceased = true;
        p.death = rand() < 0.15 ? { text: 'Young', diedYoung: true } : { text: String(dy), year: dy };
      }
      if (g > 3 && rand() < 0.08) {
        const text = pick(countries);
        p.emigration = { text, country: text.includes('AU') ? 'Australia' : text };
      }
      if (rand() < 0.15) p.noteLines = [{ kind: 'note', text: 'N ' + pick(given) + ' ' + pick(given) }];
      row.push(p);
      people.push(p);
    }
    gens.push(row);
    if (g > 0) {
      const parents = gens[g - 1];
      const weights = parents.map(() => rand() ** 2 + 0.05);
      const total = weights.reduce((a, b) => a + b, 0);
      for (const child of row) {
        let r = rand() * total;
        let k = 0;
        while (k < parents.length - 1 && r > weights[k]) r -= weights[k++];
        const parent = parents[k];
        child.parentId = parent.id;
        parent.childIds.push(child.id);
      }
    }
  }
  for (const p of gens.flat()) {
    if (p.childIds.length > 1) {
      const kids = p.childIds.map((id) => people.find((x) => x.id === id)!);
      kids.sort((a, b) => (a.birth?.year ?? 0) - (b.birth?.year ?? 0));
      p.childIds = kids.map((k) => k.id);
    }
  }
  const root = gens[0];
  families.push({ id: familyId, title, rootIds: root.map((p) => p.id), personCount: gens.flat().length });
  return gens;
}

function addUnion(person: Person, order: number, partnerName: string, partner?: Person): Union {
  const u: Union = {
    id: 'u' + (unions.length + 1),
    personId: person.id,
    order,
    partnerName,
    partnerId: partner?.id,
    partnerOrigin: rand() < 0.3 ? `(${pick(given)})` : undefined,
    partnerBirthYear: rand() < 0.2 ? 1900 + Math.floor(rand() * 90) : undefined,
    resolvedBy: partner ? 'namedRange' : undefined,
    confidence: partner ? 'high' : undefined,
  };
  unions.push(u);
  person.unionIds.push(u.id);
  if (partner) partner.unionIds.push(u.id);
  return u;
}

const a = makeFamily(1001, 'Tarvel', [1, 4, 12, 34, 78, 130, 170, 125, 46], 1790);
const b = makeFamily(1002, 'Osmira', [2, 6, 18, 40, 70, 50, 14], 1810);
const c = makeFamily(1003, 'Bekandor', [1, 3, 9, 20, 32, 25, 8], 1830);

for (const p of people) {
  if (p.sex === 'M' && p.childIds.length && rand() < 0.85) {
    const u1 = addUnion(p, 1, pick(given) + ' ' + pick(given));
    for (const cid of p.childIds) people.find((x) => x.id === cid)!.parentUnionId = u1.id;
    if (rand() < 0.04) {
      addUnion(p, 2, pick(given) + ' ' + pick(given));
      for (const cid of p.childIds) people.find((x) => x.id === cid)!.parentUnionInferred = true;
    }
  }
}

const women = (gens: Person[][]) => gens.flat().filter((p) => p.sex === 'F' && p.generation >= 2 && !p.unnamed);
const men = (gens: Person[][]) => gens.flat().filter((p) => p.sex === 'M' && p.generation >= 2 && !p.unnamed && !p.unionIds.length);
const link = (ws: Person[], ms: Person[], n: number) => {
  for (let i = 0; i < n && ws.length && ms.length; i++) {
    const w = ws.splice(Math.floor(rand() * ws.length), 1)[0];
    const m = ms.splice(Math.floor(rand() * ms.length), 1)[0];
    addUnion(m, 1, w.name.primary, w);
  }
};
link(women(a), men(b), 8);
link(women(b), men(a), 6);
link(women(c), men(a), 4);
link(women(a), men(a), 3);

const priest = a[3].find((p) => p.sex === 'M');
if (priest) priest.role = 'priest';
const nun = b[3].find((p) => p.sex === 'F');
if (nun) nun.role = 'nun';
const unknown = c[4][0];
if (unknown) unknown.sex = 'U';

for (const p of people) p.key = p.id.slice(1).padEnd(12, 'a');

const rand2 = mulberry32(777);
const AR: Record<string, string> = {
  ka: 'كا', ri: 'ري', mo: 'مو', sa: 'سا', li: 'لي', na: 'نا', te: 'تي', ro: 'رو', da: 'دا', vi: 'في', lu: 'لو', ne: 'ني',
  fa: 'فا', zo: 'زو', be: 'بي', to: 'تو', mi: 'مي', ra: 'را', go: 'غو', si: 'سي', el: 'ال', an: 'ان', or: 'ور', ul: 'ول',
};
const toArabic = (latin: string) => {
  const s = latin.toLowerCase();
  let out = '';
  for (let i = 0; i < s.length; i += 2) {
    const syl = AR[s.slice(i, i + 2)];
    if (!syl) return undefined;
    out += syl;
  }
  return out;
};
const missingAr = new Set(given.filter(() => rand2() < 0.12));
for (const p of people) {
  if (p.name.primary && !missingAr.has(p.name.primary)) {
    const ar = toArabic(p.name.primary);
    if (ar) {
      p.name.ar = ar;
      p.name.arStatus = rand2() < 0.2 ? 'draft' : 'ok';
    }
  }
  if (p.birth?.year && rand2() < 0.2) {
    const reg = String(100 + Math.floor(rand2() * 900));
    p.birth.registerEntry = reg;
    p.birth.text = `${p.birth.text} (${reg})`;
  }
  if (rand2() < 0.04) p.annotations = ['Side note ' + pick(given)];
}
const AR_TITLES: Record<string, string> = { Tarvel: 'ترفل', Osmira: 'عصميرة', Bekandor: 'بكندور' };
for (const f of families) f.titleAr = AR_TITLES[f.title];
for (const u of unions) {
  if (!u.partnerId) {
    const ar = u.partnerName.split(' ').map(toArabic);
    if (ar.every(Boolean)) u.partnerNameAr = ar.join(' ');
  }
}

const model: Model = {
  schemaVersion: 2,
  fieldSet: 'all',
  sourceStamp: 'demo',
  generatedAt: '2026-12-12T00:00:00.000Z',
  families,
  people,
  unions,
  branches: [],
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(model));
console.log(`families ${families.length}, people ${people.length}, unions ${unions.length}, linked ${unions.filter((u) => u.partnerId).length}`);
