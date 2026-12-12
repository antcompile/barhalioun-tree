import { NAMES_AR_HEADERS, type NamesArHeader } from '../shared/names/namesAr';
import type { NamesTabPlan } from '../shared/names/draft';
import { NAMES_AR_TITLE } from './config';

export interface CellRange {
  getValues(): unknown[][];
  setValues(values: unknown[][]): void;
  setValue(value: unknown): void;
}

export interface WritableSheet {
  getName(): string;
  getSheetId(): number;
  getLastRow(): number;
  getLastColumn(): number;
  getRange(row: number, column: number, numRows?: number, numColumns?: number): CellRange;
}

export interface SheetAids {
  applyStatusAids(sheet: WritableSheet, statusColumn: number, lastRow: number): void;
}

export class RefusedTabWrite extends Error {
  constructor(title: string) {
    super(`Refused to write to the tab "${title}". The visualiser writes only to ${NAMES_AR_TITLE}.`);
    this.name = 'RefusedTabWrite';
  }
}

export interface NamesTabWriteResult {
  appended: number;
  countsUpdated: number;
  proposalsFilled: number;
  zeroed: number;
  headerAdded: string[];
}

function assertNamesTab_(sheet: WritableSheet, forbiddenGids: ReadonlySet<number>): void {
  if (sheet.getName() !== NAMES_AR_TITLE || forbiddenGids.has(sheet.getSheetId())) throw new RefusedTabWrite(sheet.getName());
}

function headerColumns_(sheet: WritableSheet): { columns: Map<NamesArHeader, number>; added: string[] } {
  const lastColumn = Math.max(sheet.getLastColumn(), 0);
  const header = lastColumn > 0 ? sheet.getRange(1, 1, 1, lastColumn).getValues()[0] : [];
  const columns = new Map<NamesArHeader, number>();
  header.forEach((h, i) => {
    const key = String(h ?? '').trim().toLowerCase() as NamesArHeader;
    if ((NAMES_AR_HEADERS as readonly string[]).includes(key) && !columns.has(key)) columns.set(key, i + 1);
  });
  const added: string[] = [];
  let next = lastColumn + 1;
  for (const h of NAMES_AR_HEADERS) {
    if (columns.has(h)) continue;
    sheet.getRange(1, next).setValue(h);
    columns.set(h, next++);
    added.push(h);
  }
  return { columns, added };
}

export function writeNamesTab_(sheet: WritableSheet, plan: NamesTabPlan, forbiddenGids: ReadonlySet<number>, aids?: SheetAids): NamesTabWriteResult {
  assertNamesTab_(sheet, forbiddenGids);
  const { columns, added } = headerColumns_(sheet);
  const col = (h: NamesArHeader) => columns.get(h)!;
  const width = Math.max(...columns.values());

  for (const u of plan.updates) {
    sheet.getRange(u.row, col('count')).setValue(u.count);
    sheet.getRange(u.row, col('kind')).setValue(u.kind);
  }
  for (const f of plan.fills) {
    sheet.getRange(f.row, col('arabic')).setValue(f.arabic);
    sheet.getRange(f.row, col('source')).setValue(f.source);
  }
  for (const row of plan.zeroed) sheet.getRange(row, col('count')).setValue(0);

  if (plan.append.length) {
    const start = Math.max(sheet.getLastRow(), 1) + 1;
    const rows = plan.append.map((a) => {
      const line: unknown[] = new Array(width).fill('');
      line[col('latin') - 1] = a.latin;
      line[col('arabic') - 1] = a.arabic;
      line[col('status') - 1] = a.status;
      line[col('kind') - 1] = a.kind;
      line[col('count') - 1] = a.count;
      line[col('source') - 1] = a.source;
      return line;
    });
    sheet.getRange(start, 1, rows.length, width).setValues(rows);
  }

  aids?.applyStatusAids(sheet, col('status'), Math.max(sheet.getLastRow(), 2));
  return {
    appended: plan.append.length,
    countsUpdated: plan.updates.length,
    proposalsFilled: plan.fills.length,
    zeroed: plan.zeroed.length,
    headerAdded: added,
  };
}
