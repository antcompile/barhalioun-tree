import { bornAround, inWindow, ticks, timeRange } from '../src/client/state/timeline';
import type { Person } from '../src/shared/model';

const p = (id: string, year?: number) => ({ id, birth: year === undefined ? undefined : { text: String(year), year } }) as unknown as Person;

describe('timeline', () => {
  it('rounds the range out to 25-year ticks and ignores impossible years', () => {
    expect(timeRange([p('a', 1812), p('b', 1990), p('c'), p('d', 1200), p('e', 3000)], 2026)).toEqual({ min: 1800, max: 2000 });
    expect(timeRange([p('a')])).toBeNull();
    expect(timeRange([p('a', 1900)], 2026)).toEqual({ min: 1900, max: 1925 });
  });

  it('keeps people born within 12 years of the chosen year', () => {
    expect(inWindow(p('a', 1838), 1850)).toBe(true);
    expect(inWindow(p('a', 1862), 1850)).toBe(true);
    expect(inWindow(p('a', 1863), 1850)).toBe(false);
    expect(inWindow(p('a'), 1850)).toBe(false);
  });

  it('targets the person born closest to the year', () => {
    const r = bornAround([p('a', 1840), p('b', 1849), p('c', 1880), p('d')], 1850);
    expect(r).toEqual({ ids: ['a', 'b'], target: 'b' });
    expect(bornAround([p('a', 1700)], 1850)).toEqual({ ids: [], target: null });
  });

  it('lists tick years', () => {
    expect(ticks(1800, 1900)).toEqual([1800, 1825, 1850, 1875, 1900]);
    expect(ticks(1800, 1900, 50)).toEqual([1800, 1850, 1900]);
    expect(ticks(1725, 2025, 50)).toEqual([1750, 1800, 1850, 1900, 1950, 2000]);
  });
});

import { formatDataDate } from '../src/client/ui/DataDate';

describe('data date', () => {
  it('formats in Beirut time with Latin digits in both languages', () => {
    expect(formatDataDate('2026-12-12T23:30:00Z', 'en')).toBe('13 December 2026');
    expect(formatDataDate('2026-12-12T10:00:00Z', 'ar')).toMatch(/^12 .+ 2026$/);
    expect(formatDataDate(undefined, 'en')).toBeNull();
    expect(formatDataDate('nope', 'en')).toBeNull();
  });
});
