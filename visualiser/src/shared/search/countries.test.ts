import { countryOf } from './countries';

describe('countryOf', () => {
  it.each([
    ['Australia', 'AU'],
    ['Brisbane AU', 'AU'],
    ['Sydney, AU with all family', 'AU'],
    ['australien', 'AU'],
    ['Buenos Aires', 'AR'],
    ['USA', 'US'],
    ['United States', 'US'],
    ['Montreal Canada', 'CA'],
    ['au Canada', 'CA'],
    ['New Zealand', 'NZ'],
    ['أستراليا', 'AU'],
    ['البرازيل', 'BR'],
  ])('%s -> %s', (text, id) => expect(countryOf(text)?.id).toBe(id));

  it('returns nothing for unknown places', () => {
    expect(countryOf('somewhere')).toBeUndefined();
    expect(countryOf('')).toBeUndefined();
  });
});
