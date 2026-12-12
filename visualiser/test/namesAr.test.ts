import { buildNamesAr, arabicFor, namesArKey, usableStatus, readNamesArRows, sameAsGroups, type NamesArRow } from '../src/shared/names/namesAr';
import { planNamesTabUpdate, linkWordPairs, transliterate, proposeArabic } from '../src/shared/names/draft';
import { collectSpellings, wordsOf } from '../src/shared/names/collect';
import { parseWorkbook } from '../src/shared/parse/index';
import { familyTab, snapshot } from './helpers/grid';
import type { SheetGrid } from '../src/shared/grid';

const row = (r: number, latin: string, arabic = '', status = '', extra: Partial<NamesArRow> = {}): NamesArRow => ({
  row: r, latin, arabic, status, kind: '', count: '', source: '', same_as: '', comment: '', ...extra,
});

function namesTab(rows: string[][]): SheetGrid {
  const header = ['comment', 'latin', 'arabic', 'status', 'extra'];
  const cells = [header, ...rows].flatMap((cols, i) => cols.map((v, c) => ({ r: i + 1, c: c + 1, v })).filter((x) => x.v));
  return { gid: 99, title: 'Names_AR', index: 0, cells, merges: [] };
}

describe('Names_AR keys and status', () => {
  it('key: sanitised, NFKC, lower case, inner spaces collapsed; hyphens and doubles kept', () => {
    expect(namesArKey('  Abi   Nader ')).toBe('abi nader');
    expect(namesArKey('El-Khoury')).toBe('el-khoury');
    expect(namesArKey('Hanna')).not.toBe(namesArKey('Hana'));
  });

  it.each([
    ['يوسف', 'ok', 'ok', false],
    ['يوسف', '', 'ok', false],
    ['يوسف', 'draft', 'draft', false],
    ['يوسف', 'skip', 'skip', false],
    ['', 'skip', 'skip', false],
    ['', 'draft', 'missing', false],
    ['', 'ok', 'missing', false],
    ['يوسف', 'maybe', 'draft', true],
  ])('arabic %s with status %s', (arabic, status, expected, odd) => {
    expect(usableStatus(arabic, status)).toEqual({ status: expected, odd });
  });

  it('finds columns by header and reports duplicates', () => {
    const rows = readNamesArRows(namesTab([['', 'Youssef', 'يوسف', 'ok'], ['', 'youssef', 'يوسيف', 'draft']]));
    expect(rows[0]).toMatchObject({ latin: 'Youssef', arabic: 'يوسف', status: 'ok' });
    const names = buildNamesAr(rows);
    expect(names.entries.get('youssef')!.arabic).toBe('يوسف');
    expect(names.problems).toEqual([expect.objectContaining({ code: 'NAMES_AR_DUPLICATE', row: 3 })]);
  });
});

describe('building an Arabic name', () => {
  const names = buildNamesAr([
    row(2, 'Abi', 'أبي', 'ok'),
    row(3, 'Nader', 'نادر', 'ok'),
    row(4, 'Abi Nader', 'أبي نادر', 'draft'),
    row(5, 'Youssef', 'يوسف', 'ok'),
    row(6, 'Skipme', 'x', 'skip'),
    row(7, 'Joseph', 'جوزيف', 'ok', { same_as: 'Youssef' }),
  ]);
  it('every word known gives a name; the longest phrase wins', () => {
    expect(arabicFor(names, 'Youssef Abi Nader')).toEqual({ text: 'يوسف أبي نادر', status: 'draft' });
    expect(arabicFor(names, 'Youssef')).toEqual({ text: 'يوسف', status: 'ok' });
  });
  it('one missing or skipped word gives no Arabic name', () => {
    expect(arabicFor(names, 'Youssef Unknown')).toBeUndefined();
    expect(arabicFor(names, 'Youssef Skipme')).toBeUndefined();
  });
  it('same_as groups', () => {
    expect(sameAsGroups(names)).toEqual([expect.arrayContaining(['joseph', 'youssef'])]);
  });
  it('a person gets an Arabic name from the tab, marked draft when a draft row was used', () => {
    const fam = familyTab(5, 'Fam', { A2: 'Youssef', B2: 'Abi Nader' }, ['A2:A3']);
    const tab = namesTab([['', 'Youssef', 'يوسف', 'ok'], ['', 'Abi', 'أبي', 'draft'], ['', 'Nader', 'نادر', '']]);
    const m = parseWorkbook(snapshot([fam, tab]), { now: new Date('2026-12-12T00:00:00Z') }).model;
    expect(m.people.find((p) => p.name.primary === 'Youssef')!.name).toMatchObject({ ar: 'يوسف', arStatus: 'ok' });
    expect(m.people.find((p) => p.name.primary === 'Abi Nader')!.name).toMatchObject({ ar: 'أبي نادر', arStatus: 'draft' });
    expect(m.people.find((p) => p.name.primary === 'Padroot')!.name.ar).toBeUndefined();
  });
});

describe('draft generation', () => {
  it('collects words with a Latin letter only', () => {
    expect(wordsOf('Abi_Nader 1900 ?? يوسف Mary/Marie')).toEqual(['Abi', 'Nader', 'Mary', 'Marie']);
  });

  it('pairs Links labels word by word when the counts match', () => {
    const pairs = linkWordPairs([{ en: 'Youssef Karam', ar: 'يوسف كرم' }, { en: 'One Two Three', ar: 'واحد اثنان' }]);
    expect(pairs.get('karam')).toBe('كرم');
    expect(pairs.has('one')).toBe(false);
  });

  it('proposal order: links, then seed, then the letter rule', () => {
    const pairs = new Map([['karam', 'كرم']]);
    expect(proposeArabic('karam', pairs)).toEqual({ arabic: 'كرم', source: 'links' });
    expect(proposeArabic('boutros', pairs)).toEqual({ arabic: 'بطرس', source: 'seed' });
    expect(proposeArabic('khalden', pairs)?.source).toBe('rule');
    expect(transliterate('khalden')).toMatch(/^خ/);
  });

  it('appends new spellings, updates counts, never changes a filled row, fills an emptied one', () => {
    const existing = [row(2, 'Karam', 'كرام', 'ok', { count: '3', kind: 'given' }), row(3, 'Boutros', '', 'draft'), row(4, 'Gone', 'غون', 'ok', { count: '2' })];
    const plan = planNamesTabUpdate(
      existing,
      [
        { key: 'karam', latin: 'Karam', count: 5, kind: 'mixed' },
        { key: 'boutros', latin: 'Boutros', count: 1, kind: 'given' },
        { key: 'newname', latin: 'Newname', count: 1, kind: 'given' },
      ],
      new Map(),
    );
    expect(plan.append.map((a) => [a.latin, a.status, a.source])).toEqual([['Newname', 'draft', 'rule']]);
    expect(plan.updates).toEqual(expect.arrayContaining([{ row: 2, count: 5, kind: 'mixed' }]));
    expect(plan.fills).toEqual([{ row: 3, arabic: 'بطرس', source: 'seed' }]);
    expect(plan.fills.some((f) => f.row === 2)).toBe(false);
    expect(plan.zeroed).toEqual([4]);
  });

  it('collects spellings from a parsed model with kinds', () => {
    const fam = familyTab(5, 'Karam', { A2: { v: 'Youssef', note: 'S Mary Karam' } }, ['A2:A3']);
    const m = parseWorkbook(snapshot([fam]), { now: new Date('2026-12-12T00:00:00Z') }).model;
    const got = collectSpellings(m);
    expect(got.find((g) => g.key === 'youssef')!.kind).toBe('given');
    expect(got.find((g) => g.key === 'karam')!).toMatchObject({ kind: 'family', count: 2 });
  });
});
