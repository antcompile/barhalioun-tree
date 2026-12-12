import { orderSiblings } from '../src/shared/parse/siblings';

const names = (xs: { n: string }[]) => xs.map((x) => x.n);
const s = (n: string, sheetOrder: number, year?: number) => ({ n, sheetOrder, year });

describe('sibling display order (rule 2.3)', () => {
  it('all years known: by year, equal years keep sheet order', () => {
    expect(names(orderSiblings([s('a', 1, 1900), s('b', 2, 1890), s('c', 3, 1890)]))).toEqual(['b', 'c', 'a']);
  });
  it('no year known: sheet order', () => {
    expect(names(orderSiblings([s('b', 2), s('a', 1), s('c', 3)]))).toEqual(['a', 'b', 'c']);
  });
  it('mixed: undated stay in place, dated fill the dated slots in year order', () => {
    expect(names(orderSiblings([s('a', 1, 1920), s('b', 2), s('c', 3, 1900), s('d', 4), s('e', 5, 1910)]))).toEqual(['c', 'b', 'e', 'd', 'a']);
  });
  it('one sibling', () => {
    expect(names(orderSiblings([s('a', 1, 1900)]))).toEqual(['a']);
  });
});
