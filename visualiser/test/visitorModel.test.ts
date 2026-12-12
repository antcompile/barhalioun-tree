import { existsSync, readFileSync } from 'node:fs';
import { toVisitorModel, PERSON_FIELDS, UNION_FIELDS, MODEL_FIELDS, visitorFieldSetFromProperty } from '../src/server/visitorModel';
import type { Model } from '../src/shared/model';

const fullModel: Model = {
  schemaVersion: 2,
  fieldSet: 'all',
  sourceStamp: 's1',
  generatedAt: '2026-12-12T00:00:00Z',
  spreadsheetId: 'SHEET-ID-SECRET',
  ignoredTabs: [{ gid: 0, title: 'AN' }],
  issues: [{ code: 'LINK_STALE', severity: 'warning', gid: 1, a1: 'D323', message: 'stale' }],
  families: [{ id: 'f1', title: 'Fam', rootIds: ['p1'], personCount: 2 }],
  branches: [{ labelEn: 'Branch', labelAr: 'فرع', personId: 'p1', linked: true }],
  people: [
    {
      id: 'p1', key: 'k1', familyId: 'f1', name: { primary: 'Aaa', alternates: [], folded: 'aaa' }, sex: 'M',
      childIds: ['p2'], generation: 0, unionIds: ['u1'],
      birth: { text: '1896', year: 1896, registerEntry: '375' }, death: { text: 'Young', diedYoung: true }, deceased: true,
      emigration: { text: 'Sydney AU', country: 'Australia' }, noteLines: [{ kind: 'note', text: 'N hello' }],
      annotations: ['side'], anchors: ['Aaa_Fam'],
      cell: { gid: 1, a1: 'A2', row: 2, col: 1, rowEnd: 9 }, colour: '#46bdc6',
    },
    {
      id: 'p2', key: 'k2', familyId: 'f1', name: { primary: 'Bbb', alternates: ['Ccc'], folded: 'bbb' }, sex: 'F',
      parentId: 'p1', childIds: [], generation: 1, unionIds: [], parentUnionId: 'u1', parentUnionInferred: false,
      cell: { gid: 1, a1: 'B3', row: 3, col: 2, rowEnd: 3 }, colour: '#ff00ff',
    },
  ],
  unions: [{ id: 'u1', personId: 'p1', order: 1, partnerName: 'Ddd', partnerOrigin: 'Hasroun', partnerBirthYear: 1900, comment: '11 kids', resolvedBy: 'namedRange', confidence: 'high' }],
};

function ownerLeaks(json: string): string[] {
  const leaks: string[] = [];
  if (json.includes('SHEET-ID-SECRET')) leaks.push('spreadsheet id');
  if (/"a1"\s*:/.test(json)) leaks.push('cell address');
  if (/"cell"\s*:/.test(json)) leaks.push('cell');
  if (/"issues"\s*:/.test(json)) leaks.push('issues');
  if (/"colour"\s*:/.test(json)) leaks.push('colour');
  if (/"ignoredTabs"\s*:/.test(json)) leaks.push('ignored tabs');
  return leaks;
}

describe('toVisitorModel', () => {
  it('all: keeps every detail field and no owner field', () => {
    const v = toVisitorModel(fullModel, 'all');
    const p = v.people[0];
    expect(p.birth?.registerEntry).toBe('375');
    expect(p.noteLines).toHaveLength(1);
    expect(p.emigration?.text).toBe('Sydney AU');
    expect(p.annotations).toEqual(['side']);
    expect(v.unions[0].partnerOrigin).toBe('Hasroun');
    expect(ownerLeaks(JSON.stringify(v))).toEqual([]);
  });

  it('names: no year, note line, emigration text or register entry', () => {
    const v = toVisitorModel(fullModel, 'names');
    const json = JSON.stringify(v);
    expect(json).not.toMatch(/\b1[0-9]{3}\b/);
    expect(json).not.toContain('N hello');
    expect(json).not.toContain('Sydney');
    expect(json).not.toContain('375');
    expect(ownerLeaks(json)).toEqual([]);
    expect(v.people[1].name.alternates).toEqual(['Ccc']);
    expect(v.unions[0].partnerName).toBe('Ddd');
  });

  it('copies, never shares references with the full model', () => {
    const v = toVisitorModel(fullModel, 'all');
    v.people[0].name.alternates.push('X');
    expect(fullModel.people[0].name.alternates).toEqual([]);
  });

  it('every runtime key of the model types is placed in a group', () => {
    const seen = { person: new Set<string>(), union: new Set<string>(), model: new Set<string>() };
    for (const p of fullModel.people) Object.keys(p).forEach((k) => seen.person.add(k));
    for (const u of fullModel.unions) Object.keys(u).forEach((k) => seen.union.add(k));
    Object.keys(fullModel).forEach((k) => seen.model.add(k));
    for (const k of seen.person) expect(PERSON_FIELDS).toHaveProperty(k);
    for (const k of seen.union) expect(UNION_FIELDS).toHaveProperty(k);
    for (const k of seen.model) expect(MODEL_FIELDS).toHaveProperty(k);
  });

  it('reads the property: empty means all', () => {
    expect(visitorFieldSetFromProperty('')).toBe('all');
    expect(visitorFieldSetFromProperty(null)).toBe('all');
    expect(visitorFieldSetFromProperty(' Names ')).toBe('names');
  });

  const realModel = 'test/fixtures/real/model.full.json';
  it.skipIf(!existsSync(realModel))('real fixture: every key placed, no owner field in either copy', () => {
    const full: Model = JSON.parse(readFileSync(realModel, 'utf8'));
    for (const p of full.people) for (const k of Object.keys(p)) expect(PERSON_FIELDS).toHaveProperty(k);
    for (const u of full.unions) for (const k of Object.keys(u)) expect(UNION_FIELDS).toHaveProperty(k);
    for (const fs of ['all', 'names'] as const) {
      const json = JSON.stringify(toVisitorModel(full, fs));
      expect(ownerLeaks(json)).toEqual([]);
      if (fs === 'names') {
        expect(json).not.toMatch(/"noteLines"|"birth"|"death"|"emigration"|"registerEntry"/);
      }
    }
  });
});
