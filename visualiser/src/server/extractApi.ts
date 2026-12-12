import type { CellRec, GridSnapshot, MergeRec, NamedRangeRec, SheetGrid } from '../shared/grid';

export const SHEETS_FIELD_MASK =
  'properties.title,namedRanges,sheets(properties(sheetId,title,index,gridProperties(rowCount,columnCount)),merges,data(startRow,startColumn,rowData(values(formattedValue,note,hyperlink,effectiveFormat.backgroundColor,textFormatRuns.format.link.uri))))';

export interface ApiColor {
  red?: number;
  green?: number;
  blue?: number;
  alpha?: number;
}

export interface ApiCellData {
  formattedValue?: string;
  note?: string;
  hyperlink?: string;
  effectiveFormat?: { backgroundColor?: ApiColor };
  textFormatRuns?: { startIndex?: number; format?: { link?: { uri?: string } } }[];
}

export interface ApiGridRange {
  sheetId?: number;
  startRowIndex?: number;
  endRowIndex?: number;
  startColumnIndex?: number;
  endColumnIndex?: number;
}

export interface ApiSheet {
  properties?: { sheetId?: number; title?: string; index?: number; gridProperties?: { rowCount?: number; columnCount?: number } };
  merges?: ApiGridRange[];
  data?: { startRow?: number; startColumn?: number; rowData?: { values?: ApiCellData[] }[] }[];
}

export interface ApiSpreadsheet {
  spreadsheetId?: string;
  properties?: { title?: string };
  namedRanges?: { namedRangeId?: string; name?: string; range?: ApiGridRange }[];
  sheets?: ApiSheet[];
}

export interface ExtractApiOptions {
  spreadsheetId: string;
  sourceStamp: string;
  fetchedAt: string;
}

const channelToHex = (x: number | undefined) =>
  Math.max(0, Math.min(255, Math.round((x ?? 0) * 255)))
    .toString(16)
    .padStart(2, '0');

export function apiColorToHex(color: ApiColor | undefined): string | undefined {
  if (!color) return undefined;
  const hex = `#${channelToHex(color.red)}${channelToHex(color.green)}${channelToHex(color.blue)}`;
  return hex === '#ffffff' ? undefined : hex;
}

const RANGE_ID = /[#&?]rangeid=([^&#\s]+)/i;
const GID_RANGE = /[#&?]gid=(-?\d+)(?:[&#]range=([A-Za-z$]+\$?\d+(?::[A-Za-z$]+\$?\d+)?))?/i;

export function normaliseLink(raw: string | undefined): string | undefined {
  const link = raw?.trim();
  if (!link) return undefined;
  const internal = link.startsWith('#') || /docs\.google\.com\/spreadsheets\//i.test(link);
  if (!internal) return link;
  const rangeId = RANGE_ID.exec(link);
  if (rangeId) return `#rangeid=${decodeURIComponent(rangeId[1])}`;
  const gidRange = GID_RANGE.exec(link);
  if (gidRange) return gidRange[2] ? `#gid=${gidRange[1]}&range=${gidRange[2].replace(/\$/g, '')}` : `#gid=${gidRange[1]}`;
  return link;
}

function linkOf(cell: ApiCellData): string | undefined {
  if (cell.hyperlink) return normaliseLink(cell.hyperlink);
  const run = cell.textFormatRuns?.find((r) => r.format?.link?.uri);
  return normaliseLink(run?.format?.link?.uri);
}

function toMerge(m: ApiGridRange): MergeRec {
  return {
    r1: (m.startRowIndex ?? 0) + 1,
    c1: (m.startColumnIndex ?? 0) + 1,
    r2: m.endRowIndex ?? (m.startRowIndex ?? 0) + 1,
    c2: m.endColumnIndex ?? (m.startColumnIndex ?? 0) + 1,
  };
}

function toCells(sheet: ApiSheet): CellRec[] {
  const cells: CellRec[] = [];
  for (const block of sheet.data ?? []) {
    const row0 = block.startRow ?? 0;
    const col0 = block.startColumn ?? 0;
    (block.rowData ?? []).forEach((row, ri) => {
      (row.values ?? []).forEach((value, ci) => {
        const rec: CellRec = { r: row0 + ri + 1, c: col0 + ci + 1 };
        if (value.formattedValue !== undefined && value.formattedValue !== '') rec.v = value.formattedValue;
        if (value.note) rec.note = value.note.replace(/\r\n?/g, '\n');
        const bg = apiColorToHex(value.effectiveFormat?.backgroundColor);
        if (bg) rec.bg = bg;
        const link = linkOf(value);
        if (link) rec.link = link;
        if (rec.v !== undefined || rec.note || rec.bg || rec.link) cells.push(rec);
      });
    });
  }
  return cells.sort((a, b) => a.r - b.r || a.c - b.c);
}

function toSheet(sheet: ApiSheet, position: number): SheetGrid {
  const p = sheet.properties ?? {};
  return {
    gid: p.sheetId ?? 0,
    title: p.title ?? '',
    index: p.index ?? position,
    cells: toCells(sheet),
    merges: (sheet.merges ?? []).map(toMerge),
  };
}

function toNamedRange(nr: NonNullable<ApiSpreadsheet['namedRanges']>[number]): NamedRangeRec | undefined {
  const r = nr.range;
  if (!nr.name || !r) return undefined;
  const m = toMerge(r);
  return { id: String(nr.namedRangeId ?? nr.name), name: nr.name, gid: r.sheetId ?? 0, r1: m.r1, c1: m.c1, r2: m.r2, c2: m.c2 };
}

export function extractApi(response: ApiSpreadsheet, opts: ExtractApiOptions): GridSnapshot {
  return {
    spreadsheetId: opts.spreadsheetId,
    title: response.properties?.title ?? '',
    fetchedAt: opts.fetchedAt,
    sourceStamp: opts.sourceStamp,
    sheets: (response.sheets ?? []).map(toSheet),
    namedRanges: (response.namedRanges ?? []).map(toNamedRange).filter((x): x is NamedRangeRec => !!x),
  };
}
