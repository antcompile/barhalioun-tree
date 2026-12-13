import type { Person } from '../../shared/model';
import type { MatchedWord } from '../../shared/search/types';
import { t } from '../i18n';
import { nameText, shownName, yearsText, type NameMode } from '../tree/metrics';
import type { ModelIndex } from './modelIndex';
import { stepBetween } from '../tree/focus';

export function lineageLine(index: ModelIndex, p: Person, mode: NameMode): string {
  const parts = [shownName(p, mode)];
  let child = p;
  for (let i = 0; i < 2; i++) {
    const parent = child.parentId ? index.byId.get(child.parentId) : undefined;
    if (!parent) break;
    parts.push(t.childOf(child.sex, shownName(parent, mode)));
    child = parent;
  }
  return parts.reduce((a, b) => t.listJoin(a, b));
}

const SNIPPET_FIELDS: Partial<Record<MatchedWord['field'], () => string>> = {
  spouses: () => t.fieldSpouse,
  notes: () => t.fieldNote,
  emigration: () => t.fieldEmigration,
  register: () => t.fieldRegister,
  birth: () => t.fieldBirth,
  death: () => t.fieldDeath,
  alternates: () => t.fieldAlternate,
  anchors: () => t.fieldAnchor,
};

export function snippet(matched: MatchedWord[]): { label: string; value: string } | null {
  for (const m of matched) {
    const label = SNIPPET_FIELDS[m.field];
    if (label && m.value) return { label: label(), value: m.value };
  }
  return null;
}

export interface PersonRowData {
  id: string;
  name: string;
  lineage: string;
  family: string;
  generation: number;
  years: string;
  arabic?: string;
}

export function rowData(index: ModelIndex, p: Person, mode: NameMode, lang: 'en' | 'ar'): PersonRowData {
  const fam = index.model.families.find((f) => f.id === p.familyId);
  return {
    id: p.id,
    name: shownName(p, mode),
    lineage: lineageLine(index, p, mode),
    family: (lang === 'ar' && fam?.titleAr) || fam?.title || '',
    generation: p.generation + 1,
    years: yearsText(p),
    arabic: mode === 'latin' ? p.name.ar : p.name.ar ? nameText(p) : undefined,
  };
}

export function familyTitle(index: ModelIndex, id: string, lang: 'en' | 'ar'): string {
  const f = index.model.families.find((x) => x.id === id);
  return (lang === 'ar' && f?.titleAr) || f?.title || id;
}

function collator(lang: 'en' | 'ar') {
  return new Intl.Collator(lang === 'ar' ? 'ar-u-nu-latn' : 'en', { sensitivity: 'base' });
}

export function alphabetical(index: ModelIndex, familyId: string, mode: NameMode, lang: 'en' | 'ar'): { letter: string; people: Person[] }[] {
  const c = collator(lang);
  const people = index.model.people.filter((p) => p.familyId === familyId);
  const rank = (p: Person) => {
    const name = shownName(p, mode);
    if (p.unnamed || !name) return 2;
    return /^\p{L}/u.test(name) ? 0 : 1;
  };
  people.sort((a, b) => rank(a) - rank(b) || c.compare(shownName(a, mode), shownName(b, mode)));
  const groups: { letter: string; people: Person[] }[] = [];
  for (const p of people) {
    const name = shownName(p, mode);
    const letter = p.unnamed || !name ? '#' : name[0].toLocaleUpperCase('en');
    const last = groups[groups.length - 1];
    if (last && last.letter === letter) last.people.push(p);
    else groups.push({ letter, people: [p] });
  }
  return groups;
}

export function byGeneration(index: ModelIndex, familyId: string): { generation: number; people: Person[] }[] {
  const m = new Map<number, Person[]>();
  for (const p of index.model.people) {
    if (p.familyId !== familyId) continue;
    const list = m.get(p.generation) ?? [];
    list.push(p);
    m.set(p.generation, list);
  }
  return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([generation, people]) => ({ generation: generation + 1, people }));
}

export function byCountry(index: ModelIndex): { country: string; people: Person[] }[] {
  const m = new Map<string, Person[]>();
  for (const p of index.model.people) {
    if (!p.emigration) continue;
    const key = p.emigration.country || '';
    const list = m.get(key) ?? [];
    list.push(p);
    m.set(key, list);
  }
  return [...m.entries()]
    .sort((a, b) => (a[0] ? 0 : 1) - (b[0] ? 0 : 1) || a[0].localeCompare(b[0], 'en'))
    .map(([country, people]) => ({ country, people }));
}

export function byDecade(index: ModelIndex): { decade: number | null; people: Person[] }[] {
  const m = new Map<number | null, Person[]>();
  for (const p of index.model.people) {
    const y = p.birth?.year;
    const key = y === undefined ? null : Math.floor(y / 10) * 10;
    const list = m.get(key) ?? [];
    list.push(p);
    m.set(key, list);
  }
  return [...m.entries()]
    .sort((a, b) => (a[0] === null ? 1 : b[0] === null ? -1 : a[0] - b[0]))
    .map(([decade, people]) => ({ decade, people }));
}

export interface SpouseDetail {
  name: string;
  arabic?: string;
  order: number;
  origin?: string;
  birthYear?: number;
  comment?: string;
  targetId?: string;
  otherFamilyId?: string;
  unresolved: boolean;
}

export interface PersonDetails {
  person: Person;
  name: string;
  alternates: string[];
  arabic?: string;
  arabicDraft: boolean;
  parent?: Person;
  children: Person[];
  siblings: Person[];
  spouses: SpouseDetail[];
  birth?: { written: string; parsed?: string; approx: boolean };
  death?: { written: string; parsed?: string; approx: boolean; young: boolean; unmarried: boolean; context?: string };
  registerEntries: string[];
  emigration?: { text: string; country?: string };
  notes: string[];
  sideNotes: string[];
  motherAssumed: boolean;
  nothingRecorded: boolean;
}

function parsedDate(d: { year?: number; month?: number; day?: number } | undefined): string | undefined {
  if (!d?.year) return undefined;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (d.month && d.day) return `${d.year}-${pad(d.month)}-${pad(d.day)}`;
  if (d.month) return `${d.year}-${pad(d.month)}`;
  return String(d.year);
}

export function personDetails(index: ModelIndex, id: string): PersonDetails | null {
  const p = index.byId.get(id);
  if (!p) return null;
  const spouses: SpouseDetail[] = index.unionsOf(id).map((u) => {
    const mine = u.personId === id;
    const target = mine ? (u.partnerId ? index.byId.get(u.partnerId) : undefined) : index.byId.get(u.personId);
    return {
      name: target ? nameText(target) : u.partnerName,
      arabic: target ? target.name.ar : u.partnerNameAr,
      order: mine ? u.order : 1,
      origin: mine ? u.partnerOrigin : undefined,
      birthYear: mine ? u.partnerBirthYear ?? target?.birth?.year : target?.birth?.year,
      comment: u.comment,
      targetId: target?.id,
      otherFamilyId: target && target.familyId !== p.familyId ? target.familyId : undefined,
      unresolved: mine && !u.partnerId && !!u.partnerName && u.confidence === 'low',
    };
  });
  const birth = p.birth?.text ? { written: p.birth.text, parsed: parsedDate(p.birth), approx: !!p.birth.approx } : undefined;
  const death = p.death
    ? {
        written: p.death.text,
        parsed: parsedDate(p.death),
        approx: !!p.death.approx,
        young: !!p.death.diedYoung,
        unmarried: !!p.death.diedUnmarried,
        context: p.death.context,
      }
    : undefined;
  const notes = (p.noteLines ?? []).map((n) => n.text);
  const sideNotes = p.annotations ?? [];
  const registerEntries = [p.birth?.registerEntry, p.death?.registerEntry].filter((x): x is string => !!x);
  return {
    person: p,
    name: nameText(p),
    alternates: p.name.alternates ?? [],
    arabic: p.name.ar,
    arabicDraft: !!p.name.ar && p.name.arStatus === 'draft',
    parent: p.parentId ? index.byId.get(p.parentId) : undefined,
    children: (p.childIds ?? []).map((c) => index.byId.get(c)!).filter(Boolean),
    siblings: index.siblingsOf(id),
    spouses,
    birth,
    death,
    registerEntries,
    emigration: p.emigration,
    notes,
    sideNotes,
    motherAssumed: !!p.parentUnionInferred,
    nothingRecorded: !birth && !death && !p.emigration && !notes.length && !sideNotes.length && !p.deceased,
  };
}

export function describePath(index: ModelIndex, chain: string[], mode: NameMode): string {
  let out = shownName(index.byId.get(chain[0])!, mode);
  for (let i = 0; i + 1 < chain.length; i++) {
    const p = index.byId.get(chain[i])!;
    const next = index.byId.get(chain[i + 1])!;
    const step = stepBetween(index, p.id, next.id);
    const rel = step === 'parent' ? t.relChild(p.sex) : step === 'child' ? t.relParent(p.sex) : t.relSpouse(p.sex);
    out = t.listJoin(out, `${rel} ${shownName(next, mode)}`);
  }
  return out;
}
