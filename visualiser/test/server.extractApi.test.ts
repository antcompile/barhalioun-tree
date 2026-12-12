import { readFileSync, existsSync } from 'node:fs';
import { extractApi, normaliseLink, apiColorToHex } from '../src/server/extractApi';
import type { GridSnapshot } from '../src/shared/grid';
import { snapshotToApiResponse } from './helpers/apiResponse';

const opts = { spreadsheetId: 'synthetic', sourceStamp: 's', fetchedAt: '2026-01-01T00:00:00.000Z' };

describe('extractApi on a handmade response', () => {
  const snap = extractApi(JSON.parse(readFileSync('test/fixtures/synthetic/api-response.json', 'utf8')), opts);
  const tab = snap.sheets.find((s) => s.title === 'Tamlik')!;
  const at = (r: number, c: number) => tab.cells.find((x) => x.r === r && x.c === c);

  it('reads sheets with omitted zero ids and indexes', () => {
    expect(snap.sheets.map((s) => [s.gid, s.index])).toEqual([[0, 0], [555, 1]]);
  });
  it('turns merges into 1-based inclusive ranges', () => {
    expect(tab.merges).toEqual([{ r1: 2, c1: 1, r2: 8, c2: 1 }, { r1: 3, c1: 2, r2: 6, c2: 2 }]);
  });
  it('resolves colours, drops white, keeps empty coloured cells', () => {
    expect(at(1, 1)).toEqual({ r: 1, c: 1, v: '=COUNTIF' });
    expect(at(1, 3)).toEqual({ r: 1, c: 3, bg: '#46bdc6' });
    expect(at(1, 4)?.bg).toBe('#ff00ff');
    expect(at(1, 2)).toBeUndefined();
  });
  it('normalises notes and links', () => {
    expect(at(2, 1)?.note).toBe('B 1850\nS Mela (Hasroun)\n');
    expect(at(4, 3)?.link).toBe('#rangeid=1234567');
    expect(at(4, 4)?.link).toBe('#gid=555&range=B3:B6');
    expect(at(4, 5)?.link).toBe('http://avo_bero_tamlik/');
    expect(at(4, 5)?.bg).toBeUndefined();
  });
  it('reads named ranges with the API id', () => {
    expect(snap.namedRanges).toEqual([
      { id: '1234567', name: 'Avo_Bero_Tamlik', gid: 555, r1: 3, c1: 2, r2: 6, c2: 2 },
      { id: '99', name: 'Zero_Tab', gid: 0, r1: 2, c1: 1, r2: 2, c2: 1 },
    ]);
  });
});

describe('link and colour helpers', () => {
  it.each([
    ['#rangeid=42', '#rangeid=42'],
    ['https://docs.google.com/spreadsheets/d/x/edit#rangeid=42', '#rangeid=42'],
    ['#gid=7&range=D323:D329', '#gid=7&range=D323:D329'],
    ['https://docs.google.com/spreadsheets/d/x/edit?usp=sharing#gid=7&range=$D$3', '#gid=7&range=D3'],
    ['#gid=7', '#gid=7'],
    ['http://given_father_family/', 'http://given_father_family/'],
    ['  ', undefined],
  ])('%s', (raw, expected) => expect(normaliseLink(raw)).toBe(expected));
  it('treats an empty colour object as black and white as none', () => {
    expect(apiColorToHex({})).toBe('#000000');
    expect(apiColorToHex({ red: 1, green: 1, blue: 1 })).toBeUndefined();
    expect(apiColorToHex(undefined)).toBeUndefined();
  });
});

const pseudoPath = 'test/fixtures/pseudo/snapshot.json';
describe.skipIf(!existsSync(pseudoPath))('extractor equivalence on the pseudonymised workbook', () => {
  it('snapshot to API response and back gives the same grid', () => {
    const original: GridSnapshot = JSON.parse(readFileSync(pseudoPath, 'utf8'));
    const back = extractApi(snapshotToApiResponse(original), { spreadsheetId: original.spreadsheetId, sourceStamp: original.sourceStamp, fetchedAt: original.fetchedAt });
    const norm = (s: GridSnapshot) => ({
      sheets: s.sheets.map((sh) => ({
        gid: sh.gid,
        title: sh.title,
        index: sh.index,
        cells: [...sh.cells].sort((a, b) => a.r - b.r || a.c - b.c),
        merges: [...sh.merges].sort((a, b) => a.r1 - b.r1 || a.c1 - b.c1),
      })),
      namedRanges: [...s.namedRanges].sort((a, b) => a.name.localeCompare(b.name)),
    });
    expect(norm(back)).toEqual(norm(original));
  });
});
