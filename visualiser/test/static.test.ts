import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DOMParser } from '@xmldom/xmldom';
import { modelFromXlsx } from '../src/static/pipeline';
import type { Model } from '../src/shared/model';

const XLSX = resolve(__dirname, 'fixtures/real/Barhalioun_Families.xlsx');
const MODEL = resolve(__dirname, 'fixtures/real/model.json');
const have = existsSync(XLSX) && existsSync(MODEL);

describe.skipIf(!have)('static build pipeline on the real workbook', () => {
  it('produces the same families, people, unions and branches as the published model', () => {
    const parser = new DOMParser();
    const got = modelFromXlsx(new Uint8Array(readFileSync(XLSX)), {
      parseXml: (s) => parser.parseFromString(s, 'text/xml') as unknown as Document,
      sourceStamp: 'test',
      fetchedAt: '2026-12-12T00:00:00Z',
      now: new Date('2026-12-12T00:00:00Z'),
    });
    const want = JSON.parse(readFileSync(MODEL, 'utf8')) as Model;
    expect(got.families.map((f) => [f.id, f.personCount])).toEqual(want.families.map((f) => [f.id, f.personCount]));
    expect(got.people.length).toBe(want.people.length);
    expect(got.unions.filter((u) => u.partnerId).length).toBe(want.unions.filter((u) => u.partnerId).length);
    expect(got.branches.length).toBe(want.branches.length);
    expect(got.fieldSet).toBe('all');
    expect(got.spreadsheetId).toBeUndefined();
    expect(got.issues).toBeUndefined();
  });
});

describe('static page', () => {
  const page = resolve(__dirname, '../dist/static/index.html');
  it.skipIf(!existsSync(page))('carries no workbook id', () => {
    const html = readFileSync(page, 'utf8');
    const idFile = resolve(__dirname, 'fixtures/real/sheet-id.txt');
    const id = process.env.FAMILY_SHEET_ID || (existsSync(idFile) ? readFileSync(idFile, 'utf8').trim() : '');
    if (id) expect(html.includes(id)).toBe(false);
    expect(html).not.toMatch(/docs\.google\.com\/spreadsheets\/d\//);
  });
});
