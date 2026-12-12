import { buildIndex, search, addRecords, createIndex } from './index';
import type { SearchFields, SearchRecord } from './types';

let sheet = 0;
function rec(key: string, f: Partial<SearchFields>, family = 0, generation = 2): SearchRecord {
  return {
    key,
    fields: {
      given: '',
      alternates: [],
      arabic: [],
      family: ['Dib'],
      anchors: [],
      spouses: [],
      register: [],
      emigration: [],
      notes: [],
      ...f,
    },
    order: { family, generation, sheet: sheet++ },
  };
}

const RECORDS: SearchRecord[] = [
  rec('youssef-boutros', { given: 'Youssef', father: 'Boutros', grandfather: 'Hanna', birthYear: 1896, register: ['375'], arabic: [{ text: 'يوسف', draft: false }], fatherAr: [{ text: 'بطرس', draft: false }] }),
  rec('youssef-elias', { given: 'Youssef', father: 'Elias', grandfather: 'Boutros', birthYear: 1920 }),
  rec('boutros-youssef', { given: 'Boutros', father: 'Youssef', grandfather: 'Elias', birthYear: 1930 }),
  rec('elias-boutros', { given: 'Elias', alternates: ['Elie'], father: 'Boutros', grandfather: 'Youssef', birthYear: 1850, birthApprox: true }),
  rec('mariam', { given: 'Mariam', father: 'Elias', spouses: ['Tanios Khoury (Hasroun) 1890'], emigration: ['Brisbane AU'], family: ['Karam'] }, 1),
  rec('georges', { given: 'Georges', father: 'Nehme', notes: ['Went to Sydney with all family'], deathYear: 1962 }, 1),
  rec('fatima-ar', { given: 'Fatme', arabic: [{ text: 'فاطمة', draft: true }], family: ['Akkary'] }, 2),
  rec('aisha-ar', { given: 'Aicha', arabic: [{ text: 'عائشة', draft: false }], family: ['Akkary'] }, 2),
  rec('ahmad-ar', { given: 'Ahmad', arabic: [{ text: 'أحمد', draft: false }], family: ['Akkary'] }, 2),
  rec('abdallah', { given: 'Abdallah', father: 'Nassif', family: ['Trad'] }, 3),
  rec('charbel', { given: 'Charbel', father: 'Antoun', family: ['Trad'], birthYear: 1955 }, 3),
  rec('rose', { given: 'Rose', father: 'Antoun', family: ['Trad'], notes: ['married in Montreal'] }, 3),
  rec('tannous', { given: 'Tannous', father: 'Semaan', family: ['Abi Nader'] }, 4),
  rec('khalil', { given: 'Khalil', father: 'Semaan', family: ['Abi Nader'], anchors: ['Khalil_Semaan_AbiNader'] }, 4),
  rec('unnamed', { given: '', father: 'Semaan', family: ['Abi Nader'] }, 4),
];

const index = buildIndex(RECORDS);
const first = (q: string) => search(index, q).results[0]?.key;
const keys = (q: string) => search(index, q).results.map((r) => r.key);

describe('search ranking', () => {
  it('puts given then father ahead of a person who has both words elsewhere', () => {
    expect(first('Youssef Boutros')).toBe('youssef-boutros');
    expect(first('Boutros Youssef')).toBe('boutros-youssef');
    expect(first('Youssef son of Elias')).toBe('youssef-elias');
  });

  it('gives the full lineage bonus for three names in order', () => {
    expect(first('Elias Boutros Youssef')).toBe('elias-boutros');
    expect(first('Boutros Youssef Elias')).toBe('boutros-youssef');
  });

  it('finds by given name and birth year', () => {
    expect(first('Youssef 1920')).toBe('youssef-elias');
    expect(first('Youssef 1896')).toBe('youssef-boutros');
  });

  it('matches an approximate birth year one year off at half weight', () => {
    const r = search(index, 'Elias 1851').results.find((x) => x.key === 'elias-boutros');
    expect(r).toBeDefined();
    expect(r!.matched.find((m) => m.field === 'birth')).toBeDefined();
  });

  it('finds a death year and a decade', () => {
    expect(first('Georges 1962')).toBe('georges');
    expect(keys('1890s')).toEqual(['youssef-boutros']);
    expect(keys('1900s')).toEqual([]);
    expect(keys('1850s')).toEqual(['elias-boutros']);
  });

  it('finds the register entry number alone and with its year', () => {
    expect(first('375')).toBe('youssef-boutros');
    expect(first('1896/375')).toBe('youssef-boutros');
  });

  it('finds Arabic names with folded alef, hamza and taa marbuta', () => {
    expect(first('احمد')).toBe('ahmad-ar');
    expect(first('أحمد')).toBe('ahmad-ar');
    expect(first('فاطمه')).toBe('fatima-ar');
    expect(first('عايشه')).toBe('aisha-ar');
    expect(first('يُوسُف بن بطرس')).toBe('youssef-boutros');
  });

  it('marks draft Arabic spellings slightly lower', () => {
    const draft = search(index, 'فاطمة').results[0];
    expect(draft.matched[0]).toMatchObject({ field: 'arabic', tier: 'exact' });
    expect(draft.score).toBeCloseTo(9);
  });

  it('falls back to the Latin skeleton for an Arabic word with no Arabic spelling', () => {
    expect(keys('خليل')).toContain('khalil');
    expect(search(index, 'خليل').results.find((r) => r.key === 'khalil')!.matched[0].tier).toBe('skeleton');
  });

  it('tolerates a typing mistake', () => {
    expect(first('Abdalah')).toBe('abdallah');
    expect(first('Charbl')).toBe('charbel');
    expect(search(index, 'Charbl').results[0].matched[0].tier).toBe('typo');
  });

  it('finds respelt vowels by sound', () => {
    expect(first('Tanous')).toBe('tannous');
    expect(first('Mariem')).toBe('mariam');
  });

  it('finds equivalent names', () => {
    expect(first('Joseph Boutros')).toBe('youssef-boutros');
    expect(search(index, 'Joseph Boutros').results[0].matched[0].tier).toBe('equivalent');
    expect(keys('Antonios')).toEqual(expect.arrayContaining(['tannous']));
  });

  it('finds spouses, emigration countries and note words', () => {
    expect(first('Tanios Khoury')).toBe('mariam');
    expect(first('Mariam Australia')).toBe('mariam');
    expect(first('australie')).toBe('mariam');
    expect(first('Montreal')).toBe('rose');
    expect(first('Sydney')).toBe('georges');
  });

  it('finds named-range anchors and family names with optional particles', () => {
    expect(first('Khalil_Semaan')).toBe('khalil');
    expect(keys('Tannous abi Nader')).toEqual(['tannous']);
    expect(keys('Tannous Nader')).toEqual(['tannous']);
    expect(keys('Tannous AbiNader')).toEqual(['tannous']);
  });

  it('matches the last word as a prefix', () => {
    expect(first('Charb')).toBe('charbel');
    expect(keys('Ant').length).toBeGreaterThanOrEqual(2);
  });

  it('is case and accent insensitive', () => {
    expect(first('CHARBEL')).toBe('charbel');
    expect(first('Chärbél')).toBe('charbel');
  });

  it('does not let one field satisfy two query words', () => {
    const r = search(index, 'Charbel Charbel');
    expect(r.close).toBe(true);
    expect(r.results[0].matched).toHaveLength(1);
  });

  it('returns close matches flagged when nobody has every word', () => {
    const r = search(index, 'Charbel Zzzzzz');
    expect(r.close).toBe(true);
    expect(r.results[0]).toMatchObject({ key: 'charbel', close: true });
  });

  it('breaks ties by family, generation and sheet order', () => {
    expect(keys('Semaan')).toEqual(['tannous', 'khalil', 'unnamed']);
  });

  it('returns nothing for an empty query', () => {
    expect(search(index, '  ').total).toBe(0);
  });

  it('accepts records in slices', () => {
    const idx = createIndex();
    addRecords(idx, RECORDS.slice(0, 5));
    addRecords(idx, RECORDS.slice(5));
    expect(search(idx, 'Charbel').results[0].key).toBe('charbel');
    expect(search(idx, 'Youssef Boutros').results[0].key).toBe('youssef-boutros');
  });

  it('uses same_as groups from Names_AR', () => {
    const idx = buildIndex(RECORDS, { sameAs: [['Nassif', 'Nsaif']] });
    expect(search(idx, 'Nsaif').results[0].key).toBe('abdallah');
  });
});

describe('search speed', () => {
  it('builds 3,000 records and answers 100 queries quickly', () => {
    const syll = ['ba', 'tou', 'ros', 'el', 'ias', 'you', 'ssef', 'kha', 'lil', 'ma', 'ri', 'am', 'na', 'der', 'cha', 'bel', 'ge', 'or', 'ges', 'han'];
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const word = () => syll[Math.floor(rnd() * syll.length)] + syll[Math.floor(rnd() * syll.length)] + syll[Math.floor(rnd() * syll.length)];
    const many: SearchRecord[] = [];
    for (let i = 0; i < 3000; i++)
      many.push(rec(`p${i}`, {
        given: word(),
        father: word(),
        grandfather: word(),
        spouses: [word() + ' ' + word()],
        notes: [Array.from({ length: 8 }, word).join(' ')],
        birthYear: 1800 + Math.floor(rnd() * 220),
      }, i % 10, i % 9));
    const cpuMs = (u: NodeJS.CpuUsage) => (u.user + u.system) / 1000;
    const c0 = process.cpuUsage();
    const idx = buildIndex(many);
    const c1 = process.cpuUsage(c0);
    const c2start = process.cpuUsage();
    for (let i = 0; i < 100; i++) search(idx, `${word()} ${word().slice(0, 4)}`);
    const c2 = process.cpuUsage(c2start);
    expect(cpuMs(c1)).toBeLessThan(1000);
    expect(cpuMs(c2)).toBeLessThan(1000);
  });
});
