import { writeNamesTab_, RefusedTabWrite, type WritableSheet, type CellRange } from '../src/server/namesTab';
import type { NamesTabPlan } from '../src/shared/names/draft';

function fakeSheet(name: string, gid: number, initial: unknown[][] = []) {
  const grid: unknown[][] = initial.map((r) => [...r]);
  const writes: string[] = [];
  const set = (r: number, c: number, v: unknown) => {
    while (grid.length < r) grid.push([]);
    grid[r - 1][c - 1] = v;
  };
  const sheet: WritableSheet & { grid: unknown[][]; writes: string[] } = {
    grid,
    writes,
    getName: () => name,
    getSheetId: () => gid,
    getLastRow: () => grid.length,
    getLastColumn: () => Math.max(0, ...grid.map((r) => r.length)),
    getRange: (row, column, numRows = 1, numColumns = 1): CellRange => ({
      getValues: () => Array.from({ length: numRows }, (_, i) => Array.from({ length: numColumns }, (_, j) => grid[row - 1 + i]?.[column - 1 + j] ?? '')),
      setValues: (values) => {
        writes.push(`setValues ${row},${column}`);
        values.forEach((line, i) => line.forEach((v, j) => set(row + i, column + j, v)));
      },
      setValue: (v) => {
        writes.push(`setValue ${row},${column}`);
        set(row, column, v);
      },
    }),
  };
  return sheet;
}

const plan: NamesTabPlan = {
  append: [{ latin: 'Avo', arabic: 'افو', status: 'draft', kind: 'given', count: 3, source: 'rule' }],
  updates: [{ row: 2, count: 7, kind: 'given' }],
  fills: [{ row: 3, arabic: 'بيرو', source: 'seed' }],
  zeroed: [4],
};

describe('Names_AR writer', () => {
  it('refuses any tab not titled Names_AR and writes nothing', () => {
    const family = fakeSheet('Tamlik', 555, [['x']]);
    expect(() => writeNamesTab_(family, plan, new Set([555]))).toThrow(RefusedTabWrite);
    expect(family.writes).toEqual([]);
  });

  it('refuses a tab titled Names_AR whose gid belongs to another tab', () => {
    const disguised = fakeSheet('Names_AR', 555);
    expect(() => writeNamesTab_(disguised, plan, new Set([555]))).toThrow(RefusedTabWrite);
    expect(disguised.writes).toEqual([]);
  });

  it('creates the header on a new tab and appends rows', () => {
    const sheet = fakeSheet('Names_AR', 9);
    const result = writeNamesTab_(sheet, { append: plan.append, updates: [], fills: [], zeroed: [] }, new Set([555]));
    expect(sheet.grid[0]).toEqual(['latin', 'arabic', 'status', 'kind', 'count', 'source', 'same_as', 'comment']);
    expect(sheet.grid[1]).toEqual(['Avo', 'افو', 'draft', 'given', 3, 'rule', '', '']);
    expect(result.appended).toBe(1);
  });

  it('finds columns by header text, keeps filled rows and people columns untouched', () => {
    const sheet = fakeSheet('Names_AR', 9, [
      ['comment', 'Latin', 'Arabic', 'Status', 'Kind', 'Count', 'Source', 'same_as'],
      ['mine', 'Bero', 'بيرو', 'ok', 'given', '1', 'manual', ''],
      ['', 'Cara', '', 'draft', 'given', '2', '', ''],
      ['', 'Gone', 'غون', 'draft', 'given', '5', 'rule', ''],
    ]);
    writeNamesTab_(sheet, plan, new Set([555]));
    expect(sheet.grid[1]).toEqual(['mine', 'Bero', 'بيرو', 'ok', 'given', 7, 'manual', '']);
    expect(sheet.grid[2]).toEqual(['', 'Cara', 'بيرو', 'draft', 'given', '2', 'seed', '']);
    expect(sheet.grid[3][5]).toBe(0);
    expect(sheet.grid[3][2]).toBe('غون');
    expect(sheet.grid[4]).toEqual(['', 'Avo', 'افو', 'draft', 'given', 3, 'rule', '']);
  });
});
