export interface GridSnapshot {
  spreadsheetId: string;
  title: string;
  fetchedAt: string;
  sourceStamp: string;
  sheets: SheetGrid[];
  namedRanges: NamedRangeRec[];
}
export interface SheetGrid {
  gid: number;
  title: string;
  index: number;
  cells: CellRec[];
  merges: MergeRec[];
}
export interface CellRec {
  r: number;
  c: number;
  v?: string;
  note?: string;
  bg?: string;
  link?: string;
}
export interface MergeRec {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}
export interface NamedRangeRec {
  id: string;
  name: string;
  gid: number;
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}
