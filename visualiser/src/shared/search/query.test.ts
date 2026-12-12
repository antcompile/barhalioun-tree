import { parseQuery } from './query';

const kinds = (q: string) => parseQuery(q).words.map((w) => `${w.k1}:${w.kind}${w.optional ? '?' : ''}${w.prefix ? '*' : ''}`);

describe('parseQuery', () => {
  it('drops joining words in every language', () => {
    expect(kinds('Youssef son of Boutros')).toEqual(['youssef:name', 'boutros:name*']);
    expect(kinds('Marie née Khoury')).toEqual(['marie:name', 'khoury:name*']);
    expect(kinds('يوسف بن بطرس')).toEqual(['يوسف:name', 'بطرس:name*']);
  });
  it('flags particles as optional', () => {
    expect(kinds('Elias el Khoury')).toEqual(['elias:name', 'el:name?', 'khoury:name*']);
    expect(kinds('ابو يوسف')).toEqual(['ابو:name?', 'يوسف:name*']);
  });
  it('reads years, decades and register entries', () => {
    expect(kinds('Elias 1896')).toEqual(['elias:name', '1896:year']);
    expect(kinds('1950s')).toEqual(['1950:decade']);
    expect(kinds("1950's")).toEqual(['1950:decade']);
    expect(kinds('1896/375')).toEqual(['1896:year', '375:register']);
    expect(kinds('375')).toEqual(['375:number*']);
    expect(kinds('١٨٩٦')).toEqual(['1896:year']);
    expect(kinds('1850?')).toEqual(['1850:year']);
  });
  it('treats an all-particle query as required', () => {
    expect(kinds('abi')).toEqual(['abi:name*']);
  });
  it('reads chat-style Arabic digits inside words', () => {
    expect(kinds('7anna')).toEqual(['hanna:name*']);
  });
});
