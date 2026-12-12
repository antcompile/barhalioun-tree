import type { FieldSet, Model, Person, Union, Family, Branch, Issue } from '../shared/model';

type Group = 'names' | 'details' | 'owner';

export const PERSON_FIELDS = {
  id: 'names',
  key: 'names',
  familyId: 'names',
  name: 'names',
  sex: 'names',
  role: 'names',
  parentId: 'names',
  childIds: 'names',
  generation: 'names',
  unionIds: 'names',
  parentUnionId: 'names',
  parentUnionInferred: 'names',
  unnamed: 'names',
  birth: 'details',
  death: 'details',
  deceased: 'details',
  emigration: 'details',
  noteLines: 'details',
  annotations: 'details',
  anchors: 'details',
  cell: 'owner',
  colour: 'owner',
} as const satisfies Record<keyof Person, Group>;

export const UNION_FIELDS = {
  id: 'names',
  personId: 'names',
  order: 'names',
  partnerName: 'names',
  partnerNameAr: 'names',
  partnerId: 'names',
  partnerOrigin: 'details',
  partnerBirthYear: 'details',
  comment: 'details',
  resolvedBy: 'details',
  confidence: 'details',
} as const satisfies Record<keyof Union, Group>;

export const FAMILY_FIELDS = {
  id: 'names',
  title: 'names',
  titleAr: 'names',
  rootIds: 'names',
  personCount: 'names',
} as const satisfies Record<keyof Family, Group>;

export const BRANCH_FIELDS = {
  labelEn: 'names',
  labelAr: 'names',
  personId: 'names',
  linked: 'names',
} as const satisfies Record<keyof Branch, Group>;

export const MODEL_FIELDS = {
  schemaVersion: 'names',
  fieldSet: 'names',
  sourceStamp: 'names',
  generatedAt: 'names',
  families: 'names',
  people: 'names',
  unions: 'names',
  branches: 'names',
  issues: 'owner',
  ignoredTabs: 'owner',
  spreadsheetId: 'owner',
  about: 'names',
} as const satisfies Record<keyof Model, Group>;

function groupsFor(fieldSet: FieldSet): Set<Group> {
  return new Set<Group>(fieldSet === 'all' ? ['names', 'details'] : ['names']);
}

function deepCopy<T>(v: T): T {
  return v === null || typeof v !== 'object' ? v : JSON.parse(JSON.stringify(v));
}

function pickAllowed<T extends object>(src: T, table: Record<string, Group>, groups: Set<Group>): T {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(table)) {
    if (!groups.has(table[k])) continue;
    const v = (src as Record<string, unknown>)[k];
    if (v !== undefined) out[k] = deepCopy(v);
  }
  return out as T;
}

const SHEET_ADDRESS = /docs\.google\.com|spreadsheets\/d\/|https?:\/\//i;

const PRIVATE_DETAIL = new Set(['colour', 'chosenGid']);

export function publicIssue(i: Issue): Issue {
  const out: Issue = { code: i.code, severity: i.severity, gid: i.gid, a1: i.a1, message: i.message };
  if (i.personId) out.personId = i.personId;
  if (i.detail) {
    const detail: Record<string, string> = {};
    for (const [k, val] of Object.entries(i.detail)) if (!PRIVATE_DETAIL.has(k) && !SHEET_ADDRESS.test(String(val))) detail[k] = String(val);
    if (Object.keys(detail).length) out.detail = detail;
  }
  return out;
}

export function toVisitorModel(full: Model, fieldSet: FieldSet): Model {
  const groups = groupsFor(fieldSet);
  return {
    schemaVersion: 2,
    fieldSet,
    sourceStamp: full.sourceStamp,
    generatedAt: full.generatedAt,
    families: full.families.map((f) => pickAllowed(f, FAMILY_FIELDS, groups)),
    people: full.people.map((p) => pickAllowed(p, PERSON_FIELDS, groups)),
    unions: full.unions.map((u) => pickAllowed(u, UNION_FIELDS, groups)),
    branches: full.branches.map((b) => pickAllowed(b, BRANCH_FIELDS, groups)),
    ...(full.about ? { about: deepCopy(full.about) } : {}),
  };
}

export function visitorFieldSetFromProperty(prop: string | null | undefined): FieldSet {
  return (prop ?? '').trim().toLowerCase() === 'names' ? 'names' : 'all';
}
