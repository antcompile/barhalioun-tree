import { colToLetters, lettersToCol, parseA1, parseRange, rangeToA1, toA1 } from '../src/shared/a1';

describe('a1', () => {
  it('converts columns both ways', () => {
    for (const [n, s] of [[1, 'A'], [26, 'Z'], [27, 'AA'], [52, 'AZ'], [53, 'BA'], [702, 'ZZ'], [703, 'AAA']] as const) {
      expect(colToLetters(n)).toBe(s);
      expect(lettersToCol(s)).toBe(n);
    }
    expect(lettersToCol('ab')).toBe(28);
    expect(() => colToLetters(0)).toThrow();
  });
  it('formats and parses cells', () => {
    expect(toA1(12, 2)).toBe('B12');
    expect(parseA1('$B$12')).toEqual({ r: 12, c: 2 });
    expect(parseA1('B0')).toBeUndefined();
    expect(parseA1('12')).toBeUndefined();
    expect(rangeToA1(3, 4, 3, 4)).toBe('D3');
    expect(rangeToA1(3, 4, 9, 4)).toBe('D3:D9');
  });
  it('parses ranges with sheet titles', () => {
    expect(parseRange('D323:D329')).toEqual({ unquotedSheetTitle: undefined, r1: 323, c1: 4, r2: 329, c2: 4 });
    expect(parseRange("'Abi Nader'!$E$16:$E$19")).toEqual({ unquotedSheetTitle: 'Abi Nader', r1: 16, c1: 5, r2: 19, c2: 5 });
    expect(parseRange('Trad!D3:D9')?.unquotedSheetTitle).toBe('Trad');
    expect(parseRange("'It''s'!A1")?.unquotedSheetTitle).toBe("It's");
    expect(parseRange('$E$9')).toMatchObject({ r1: 9, c1: 5, r2: 9, c2: 5 });
    expect(parseRange('B5:A1')).toMatchObject({ r1: 1, c1: 1, r2: 5, c2: 2 });
    expect(parseRange('#REF!')).toBeUndefined();
  });
});
