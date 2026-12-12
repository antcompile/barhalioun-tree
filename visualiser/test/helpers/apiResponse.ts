import type { GridSnapshot } from '../../src/shared/grid';
import type { ApiCellData, ApiSpreadsheet, ApiColor } from '../../src/server/extractApi';

function hexToApi(hex: string): ApiColor {
  const n = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255;
  return { red: n(1), green: n(3), blue: n(5) };
}

const omitZero = (n: number) => (n === 0 ? undefined : n);

export function snapshotToApiResponse(snapshot: GridSnapshot): ApiSpreadsheet {
  return {
    spreadsheetId: snapshot.spreadsheetId,
    properties: { title: snapshot.title },
    namedRanges: snapshot.namedRanges.map((nr) => ({
      namedRangeId: nr.id,
      name: nr.name,
      range: { sheetId: omitZero(nr.gid), startRowIndex: omitZero(nr.r1 - 1), endRowIndex: nr.r2, startColumnIndex: omitZero(nr.c1 - 1), endColumnIndex: nr.c2 },
    })),
    sheets: snapshot.sheets.map((s) => {
      const maxRow = Math.max(0, ...s.cells.map((c) => c.r));
      const rows: { values?: ApiCellData[] }[] = Array.from({ length: maxRow }, () => ({}));
      for (const c of s.cells) {
        const row = rows[c.r - 1];
        row.values = row.values ?? [];
        while (row.values.length < c.c) row.values.push({ effectiveFormat: { backgroundColor: { red: 1, green: 1, blue: 1 } } });
        const cell: ApiCellData = { effectiveFormat: { backgroundColor: c.bg ? hexToApi(c.bg) : { red: 1, green: 1, blue: 1 } } };
        if (c.v !== undefined) cell.formattedValue = c.v;
        if (c.note) cell.note = c.note;
        if (c.link) {
          if (c.link.startsWith('#')) cell.hyperlink = `https://docs.google.com/spreadsheets/d/${snapshot.spreadsheetId}/edit${c.link}`;
          else cell.textFormatRuns = [{ format: { link: { uri: c.link } } }];
        }
        row.values[c.c - 1] = cell;
      }
      return {
        properties: { sheetId: omitZero(s.gid), title: s.title, index: omitZero(s.index) },
        merges: s.merges.map((m) => ({ sheetId: omitZero(s.gid), startRowIndex: omitZero(m.r1 - 1), endRowIndex: m.r2, startColumnIndex: omitZero(m.c1 - 1), endColumnIndex: m.c2 })),
        data: [{ rowData: rows }],
      };
    }),
  };
}
