import { arabicToSkeleton, editDistanceWithin, isArabic, k1Words, k2, k3, kaVariants, kaWords } from './keys';

describe('K1', () => {
  it.each([
    ['Élie', ['elie']],
    ['Straße', ['strasse']],
    ['Æsop Œuvre Øre Łukasz', ['aesop', 'oeuvre', 'ore', 'lukasz']],
    ['Abi-Nader', ['abi', 'nader']],
    ['Given_Father_Family', ['given', 'father', 'family']],
    ['First/Second, Third (Place) [x]', ['first', 'second', 'third', 'place', 'x']],
    ["O'Brien St.Charbel Ma`ruf", ['obrien', 'stcharbel', 'maruf']],
    ['  ', []],
    ['?', []],
  ])('%s', (input, expected) => expect(k1Words(input)).toEqual(expected));

  it('reads chat digits in queries only', () => {
    expect(k1Words('7anna 3li 5alil', { query: true })).toEqual(['hanna', 'li', 'khalil']);
    expect(k1Words('7anna', {})).toEqual(['7anna']);
    expect(k1Words('1896', { query: true })).toEqual(['1896']);
  });
});

describe('K2', () => {
  it.each([
    ['philip', 'feleb'],
    ['jack', 'jak'],
    ['qassis', 'kases'],
    ['djamil', 'jamel'],
    ['ghassan', 'gasan'],
    ['thomas', 'tomas'],
    ['dhaher', 'daher'],
    ['charbel', 'sharbel'],
    ['khalil', 'khalel'],
    ['cecile', 'sesele'],
    ['camil', 'kamel'],
    ['george', 'jeorje'],
    ['victor', 'fektor'],
    ['paul', 'bol'],
    ['ouardi', 'warde'],
    ['youssef', 'yosef'],
    ['yusuf', 'yosof'],
    ['tannous', 'tanos'],
    ['nehme', 'nehme'],
    ['hannah', 'hana'],
    ['maryam', 'maream'],
  ])('%s -> %s', (input, expected) => expect(k2(input)).toBe(expected));

  it('makes common respellings equal', () => {
    expect(k2('youssef')).toBe(k2('yousef'));
    expect(k2('boutros')).toBe(k2('butros'));
    expect(k2('elias')).toBe(k2('elyas'));
    expect(k2('khoury')).toBe(k2('khouri'));
    expect(k2('chahine')).toBe(k2('shahine'));
  });
});

describe('K3', () => {
  it.each([
    ['elias', 'els'],
    ['youssef', 'ysf'],
    ['khoury', 'khr'],
    ['abdallah', 'abdl'],
    ['eli', ''],
    ['ana', ''],
  ])('%s -> %s', (input, expected) => expect(k3(input)).toBe(expected));
});

describe('KA', () => {
  it('folds alef forms, yeh, taa marbuta, waw and yeh hamza, harakat and tatweel', () => {
    expect(kaWords('أحمد إلياس آمنة ٱبن')).toEqual(['احمد', 'الياس', 'امنه', 'ابن']);
    expect(kaWords('مُوسَى')).toEqual(['موسي']);
    expect(kaWords('مؤمن بئر سماء')).toEqual(['مومن', 'بير', 'سما']);
    expect(kaWords('جـرجـس')).toEqual(['جرجس']);
    expect(kaWords('کریم')).toEqual(['كريم']);
    expect(kaWords('١٩٠٠')).toEqual(['1900']);
    expect(kaWords('يوسف، جرجس')).toEqual(['يوسف', 'جرجس']);
  });
  it('indexes al- words with and without the article when three letters remain', () => {
    expect(kaVariants('الخوري')).toEqual(['الخوري', 'خوري']);
    expect(kaVariants('الله')).toEqual(['الله']);
  });
  it('detects Arabic script', () => {
    expect(isArabic('يوسف')).toBe(true);
    expect(isArabic('youssef')).toBe(false);
  });
});

describe('Arabic to Latin skeleton', () => {
  it.each([
    ['يوسف', 'ysf'],
    ['الياس', 'ls'],
    ['خوري', 'khr'],
    ['شاهين', 'shhn'],
    ['جرجس', 'jrjs'],
    ['حنا', 'hn'],
    ['فاطمة', 'ftm'],
  ])('%s -> %s', (input, expected) => expect(arabicToSkeleton(input)).toBe(expected));

  it('matches the Latin skeleton of the same name', () => {
    expect(arabicToSkeleton('يوسف')).toBe(k3('youssef'));
    expect(arabicToSkeleton('خوري')).toBe(k3('khoury'));
    expect(arabicToSkeleton('شاهين')).toBe(k3('chahine'));
    expect(arabicToSkeleton('حنا')).toBe(k3('hanna'));
  });
});

describe('edit distance', () => {
  it.each([
    ['joseph', 'josep', 1, true],
    ['joseph', 'josehp', 1, true],
    ['joseph', 'jozeph', 1, true],
    ['joseph', 'jozehp', 1, false],
    ['abdallah', 'abdalah', 2, true],
    ['abdallah', 'abdula', 2, false],
    ['abcd', 'abcd', 0, true],
  ])('%s %s within %d', (a, b, max, ok) => expect(editDistanceWithin(a as string, b as string, max as number)).toBe(ok));
});
