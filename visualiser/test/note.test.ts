import { parseNote } from '../src/shared/parse/note';
import { parseDateValue, parseDeath } from '../src/shared/parse/dates';
import { parseSpouseEntry, parseSpouseEntries } from '../src/shared/parse/unions';
import { parseName } from '../src/shared/parse/name';

describe('note lines', () => {
  it('template A with blanks', () => {
    const n = parseNote('B  1896/375    D  Single\nS  \nE  \nN  \n\n');
    expect(n).toMatchObject({ birth: '1896/375', death: 'Single', spouses: [] });
    expect(n.lines).toEqual([{ kind: 'birthDeath', text: 'B  1896/375    D  Single' }]);
  });
  it('template B with an Or line, and an Or line that carries a birth', () => {
    expect(parseNote('Or Other / Third\nB 1900').orNames).toEqual(['Other / Third']);
    expect(parseNote('Or Pobrou B 1888/174')).toMatchObject({ orNames: ['Pobrou'], birth: '1888/174' });
  });
  it('S1, S 1 and two spouses on one line', () => {
    expect(parseNote('S1 Aaa\nS 2 Bbb').spouses).toEqual([
      { order: 1, text: 'Aaa' },
      { order: 2, text: 'Bbb' },
    ]);
    expect(parseNote('S 1 Aaa Bbb 2 Ccc Ddd').spouses).toEqual([
      { order: 1, text: 'Aaa Bbb' },
      { order: 2, text: 'Ccc Ddd' },
    ]);
  });
  it('lowercase s, a wrapped spouse line, an R line', () => {
    const n = parseNote('s Aaa\nBbb Ccc\nR 92\nE Sydney');
    expect(n.spouses).toEqual([{ order: undefined, text: 'Aaa Bbb Ccc' }]);
    expect(n.lines.map((l) => l.kind)).toEqual(['spouse', 'spouse', 'register', 'emigration']);
    expect(n.emigration).toBe('Sydney');
  });
  it('a name starting with S is not a spouse line', () => {
    const n = parseNote('Sami the elder\nB 1900');
    expect(n.spouses).toEqual([]);
    expect(n.unknownLines).toEqual(['Sami the elder']);
  });
  it('letters survive hidden characters and non-breaking spaces', () => {
    expect(parseNote('​B 1900 D Young').birth).toBe('1900');
    expect(parseNote('B 1900 D Young').death).toBe('Young');
  });
  it('a D line on its own', () => {
    expect(parseNote('B 1900\nD WW1').death).toBe('WW1');
  });
});

describe('dates', () => {
  const Y = 2026;
  it.each([
    ['1904', { year: 1904, text: '1904' }],
    ['1896/375', { year: 1896, registerEntry: '375', text: '1896' }],
    ['17/02/1935', { year: 1935, month: 2, day: 17 }],
    ['1850?', { year: 1850, approx: true }],
    ['?', { approx: true }],
    ['1896/375 1897', { year: 1896, registerEntry: '375', alternatives: ['1897'] }],
  ])('%s', (input, expected) => {
    expect(parseDateValue(input, Y).info).toMatchObject(expected);
  });
  it('digits that fit no shape are reported, words are not', () => {
    expect(parseDateValue('12-ish', Y).unparsedDigits).toBe(true);
    expect(parseDateValue('unknown', Y).unparsedDigits).toBe(false);
  });
  it('death words set flags and WW1 is a context, not an unparsed date', () => {
    expect(parseDeath('Young', Y).info).toMatchObject({ diedYoung: true });
    expect(parseDeath('Single', Y).info).toMatchObject({ diedUnmarried: true });
    expect(parseDeath('Baby', Y).info).toMatchObject({ diedYoung: true });
    expect(parseDeath('WW1', Y)).toMatchObject({ info: { context: 'WW1' }, unparsedDigits: false });
  });
});

describe('spouse entries', () => {
  it('name, place, year, comment', () => {
    expect(parseSpouseEntry({ text: 'Mary Joseph Karam (Hasroun)1856' }, 1)).toEqual({ order: 1, name: 'Mary Joseph Karam', origin: 'Hasroun', birthYear: 1856 });
    expect(parseSpouseEntry({ order: 1, text: 'Aaa Bbb no offspring' }, 1)).toMatchObject({ name: 'Aaa Bbb', comment: 'no offspring' });
    expect(parseSpouseEntry({ text: 'Aaa Bbb(11Kids)' }, 1)).toMatchObject({ name: 'Aaa Bbb', comment: '11Kids' });
    expect(parseSpouseEntry({ text: 'Aaa Bbb 1943' }, 1)).toMatchObject({ name: 'Aaa Bbb', birthYear: 1943 });
  });
  it('named-range style', () => {
    expect(parseSpouseEntry({ text: 'Given_Father_Family' }, 1)).toMatchObject({ name: 'Given Father Family', rangeStyleName: 'Given_Father_Family' });
  });
  it('orders are unique', () => {
    expect(parseSpouseEntries([{ text: 'A' }, { text: 'B' }]).map((e) => e.order)).toEqual([1, 2]);
  });
});

describe('cell names', () => {
  it('question marks and empty cells', () => {
    expect(parseName('??', 2026)).toMatchObject({ primary: '??', unknown: true, unnamed: false });
    expect(parseName('', 2026)).toMatchObject({ primary: '', unnamed: true });
  });
});
