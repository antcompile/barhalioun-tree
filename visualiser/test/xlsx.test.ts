import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { DOMParser } from '@xmldom/xmldom';
import { extractXlsx, withoutCommentNoise } from '../src/xlsx/extractXlsx';
import type { GridSnapshot, SheetGrid } from '../src/shared/grid';
import { realVocabularyOf } from '../scripts/pseudonymise';

const parser = new DOMParser();
const parseXml = (s: string) => parser.parseFromString(s, 'text/xml') as unknown as Document;

const MAIN = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

function syntheticWorkbook(): Uint8Array {
  const files: Record<string, Uint8Array> = {
    'xl/workbook.xml': strToU8(
      `<workbook ${MAIN}><sheets><sheet name="FamOne" sheetId="1" r:id="rId1"/><sheet name="Other" sheetId="2" r:id="rId2"/></sheets>` +
        `<definedNames><definedName name="Adam_Root_Fam">'FamOne'!$A$2:$A$5</definedName><definedName name="_xlnm.Print_Area">'FamOne'!$A$1:$B$2</definedName></definedNames></workbook>`,
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/>` +
        `<Relationship Id="rId2" Type="${REL}/worksheet" Target="worksheets/sheet2.xml"/></Relationships>`,
    ),
    'xl/theme/theme1.xml': strToU8(
      `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:themeElements><a:clrScheme name="S">` +
        `<a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="000000"/></a:dk2><a:lt2><a:srgbClr val="FFFFFF"/></a:lt2>` +
        `<a:accent1><a:srgbClr val="4285F4"/></a:accent1><a:accent2><a:srgbClr val="EA4335"/></a:accent2><a:accent3><a:srgbClr val="FBBC04"/></a:accent3>` +
        `<a:accent4><a:srgbClr val="34A853"/></a:accent4><a:accent5><a:srgbClr val="FF6D01"/></a:accent5><a:accent6><a:srgbClr val="46BDC6"/></a:accent6>` +
        `</a:clrScheme></a:themeElements></a:theme>`,
    ),
    'xl/styles.xml': strToU8(
      `<styleSheet ${MAIN}><numFmts count="1"><numFmt numFmtId="164" formatCode="d/m/yyyy"/></numFmts>` +
        `<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>` +
        `<fill><patternFill patternType="solid"><fgColor theme="9"/></patternFill></fill>` +
        `<fill><patternFill patternType="solid"><fgColor rgb="FFFF00FF"/></patternFill></fill>` +
        `<fill><patternFill patternType="solid"><fgColor rgb="FFFFFFFF"/></patternFill></fill></fills>` +
        `<cellXfs count="5"><xf fillId="0" numFmtId="0"/><xf fillId="2" numFmtId="0"/><xf fillId="3" numFmtId="0"/><xf fillId="4" numFmtId="0"/><xf fillId="0" numFmtId="164"/></cellXfs></styleSheet>`,
    ),
    'xl/sharedStrings.xml': strToU8(
      `<sst ${MAIN}><si><t>Adam</t></si><si><r><t>Ev</t></r><r><t xml:space="preserve">a
/Eve</t></r><rPh><t>x</t></rPh></si><si><t></t></si></sst>`,
    ),
    'xl/worksheets/sheet1.xml': strToU8(
      `<worksheet ${MAIN}><sheetData>` +
        `<row r="1"><c r="A1"><f>COUNTIF(2:9,"&gt;b1")</f><v>3</v></c><c r="C1" s="1"/><c r="D1" s="2"/></row>` +
        `<row r="2"><c r="A2" s="1" t="s"><v>0</v></c><c r="B2" s="2" t="s"><v>1</v></c><c r="D2" s="3" t="s"><v>2</v></c></row>` +
        `<row r="3"><c r="B3" s="2" t="inlineStr"><is><t>Inline</t></is></c><c r="C3" t="str"><v>formula text</v></c><c r="D3" s="4"><v>45000</v></c><c r="E3"><v>1.5</v></c></row>` +
        `<row r="4"><c r="B4" s="1"/></row>` +
        `</sheetData><mergeCells count="1"><mergeCell ref="A2:A5"/></mergeCells>` +
        `<hyperlinks><hyperlink ref="B2" location="Adam_Root_Fam"/><hyperlink ref="B3" location="'FamOne'!$A$2:$A$5"/><hyperlink ref="B4" r:id="rId9"/></hyperlinks></worksheet>`,
    ),
    'xl/worksheets/_rels/sheet1.xml.rels': strToU8(
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="${REL}/comments" Target="../comments1.xml"/>` +
        `<Relationship Id="rId9" Type="${REL}/hyperlink" Target="http://adam_root_fam/" TargetMode="External"/></Relationships>`,
    ),
    'xl/comments1.xml': strToU8(
      `<comments ${MAIN}><authors><author></author></authors><commentList>` +
        `<comment ref="A2" authorId="0"><text><t xml:space="preserve">B 1896/375   D Young\r\nS Eve\r\n</t></text></comment>` +
        `<comment ref="F9" authorId="0"><text><r><t>note </t></r><r><t>only</t></r></text></comment></commentList></comments>`,
    ),
    'xl/worksheets/sheet2.xml': strToU8(`<worksheet ${MAIN}><sheetData/></worksheet>`),
  };
  return zipSync(files);
}

const cellAt = (sh: SheetGrid, r: number, c: number) => sh.cells.find((x) => x.r === r && x.c === c);

describe('extractXlsx on a synthetic workbook', () => {
  const snap = extractXlsx(syntheticWorkbook(), {
    parseXml,
    gids: [
      { title: 'Fam/One', gid: 11, index: 0 },
      { title: 'Elsewhere', gid: 22, index: 1 },
    ],
    sourceStamp: 'stamp',
  });
  const fam = snap.sheets[0];

  it('matches tabs to gids by title and falls back to a negative gid', () => {
    expect(snap.sheets.map((s) => [s.gid, s.title, s.index])).toEqual([
      [11, 'Fam/One', 0],
      [-2, 'Other', 1],
    ]);
    expect(snap.sourceStamp).toBe('stamp');
  });

  it('reads values, rich text, inline strings, formulas and numbers', () => {
    expect(cellAt(fam, 1, 1)?.v).toBe('3');
    expect(cellAt(fam, 2, 1)?.v).toBe('Adam');
    expect(cellAt(fam, 2, 2)?.v).toBe('Eva\n/Eve');
    expect(cellAt(fam, 3, 2)?.v).toBe('Inline');
    expect(cellAt(fam, 3, 3)?.v).toBe('formula text');
    expect(cellAt(fam, 3, 4)?.v).toBe('15/3/2023');
    expect(cellAt(fam, 3, 5)?.v).toBe('1.5');
  });

  it('resolves fills, theme colours, and drops white and none', () => {
    expect(cellAt(fam, 1, 3)?.bg).toBe('#46bdc6');
    expect(cellAt(fam, 2, 2)?.bg).toBe('#ff00ff');
    expect(cellAt(fam, 2, 4)).toBeUndefined();
    expect(cellAt(fam, 4, 2)?.bg).toBe('#46bdc6');
  });

  it('reads notes as plain text with normalised line breaks', () => {
    expect(cellAt(fam, 2, 1)?.note).toBe('B 1896/375   D Young\nS Eve\n');
    expect(cellAt(fam, 9, 6)).toEqual({ r: 9, c: 6, note: 'note only' });
  });

  it('rewrites links to one format', () => {
    expect(cellAt(fam, 2, 2)?.link).toBe('#rangeid=Adam_Root_Fam');
    expect(cellAt(fam, 3, 2)?.link).toBe('#gid=11&range=A2:A5');
    expect(cellAt(fam, 4, 2)?.link).toBe('http://adam_root_fam/');
  });

  it('reads merges and named ranges, skipping built-in names', () => {
    expect(fam.merges).toEqual([{ r1: 2, c1: 1, r2: 5, c2: 1 }]);
    expect(snap.namedRanges).toEqual([{ id: 'Adam_Root_Fam', name: 'Adam_Root_Fam', gid: 11, r1: 2, c1: 1, r2: 5, c2: 1 }]);
  });
});

const REAL = resolve(__dirname, 'fixtures/real/snapshot.json');
const PSEUDO = resolve(__dirname, 'fixtures/pseudo/snapshot.json');
const FAMILY_TAB_FILLED: Record<number, number> = {
  2044667540: 184,
  936893757: 347,
  528946468: 78,
  1876730235: 88,
  1579737815: 81,
  746797957: 132,
  1819164412: 102,
  218775057: 128,
  364413105: 131,
  1199901432: 767,
};
const LEGENDS: Record<number, string[]> = {
  2044667540: ['#46bdc6', '#ff00ff', '#ffff00', '#ff9900'],
  936893757: ['#46bdc6', '#ff00ff', '#ffff00', '#ff9900'],
  528946468: ['#46bdc6', '#ff00ff', '#ffff00', '#ff9900'],
  1876730235: ['#46bdc6', '#ff00ff', '#ffff00', '#ff9900'],
  1579737815: ['#46bdc6', '#ff00ff', '#ffff00', '#ff9900'],
  746797957: ['#46bdc6', '#ff00ff', '#ffff00', '#ff9900'],
  1819164412: ['#d0e0e3', '#ff00ff', '#ffff00', '#ff9900'],
  218775057: ['#d3e3fd', '#c27ba0', '#ffff00', '#ff9900'],
  364413105: ['#46bdc6', '#ff00ff', '#ffff00', '#ff9900'],
  1199901432: ['#d0e0e3', '#ff00ff', '#ffff00', '#ff9900'],
};

function linkKind(link: string): 'named' | 'literal' | 'http' | 'other' {
  if (link.startsWith('#rangeid=')) return 'named';
  if (link.startsWith('#gid=')) return 'literal';
  if (/^https?:\/\//.test(link)) return 'http';
  return 'other';
}

function assertWorkbookShape(snap: GridSnapshot) {
  expect(snap.sheets).toHaveLength(15);
  expect(snap.namedRanges).toHaveLength(127);
  let notes = 0;
  const links = { named: 0, literal: 0, http: 0, other: 0 };
  for (const sh of snap.sheets) {
    const expectedFilled = FAMILY_TAB_FILLED[sh.gid];
    if (expectedFilled === undefined) continue;
    expect([sh.gid, sh.cells.filter((c) => c.r >= 2 && c.bg).length]).toEqual([sh.gid, expectedFilled]);
    const legend = sh.cells.filter((c) => c.r === 1 && c.bg && !c.v).sort((a, b) => a.c - b.c).map((c) => c.bg);
    expect([sh.gid, legend]).toEqual([sh.gid, LEGENDS[sh.gid]]);
    notes += sh.cells.filter((c) => c.r >= 2 && c.note !== undefined).length;
    for (const c of sh.cells) if (c.link && c.bg && c.r >= 2) links[linkKind(c.link)]++;
  }
  expect(notes).toBe(1989);
  expect(links).toEqual({ named: 91, literal: 21, http: 4, other: 0 });
}

describe.skipIf(!existsSync(REAL))('real snapshot (local only)', () => {
  const real = existsSync(REAL) ? (JSON.parse(readFileSync(REAL, 'utf8')) as GridSnapshot) : ({ sheets: [], namedRanges: [] } as unknown as GridSnapshot);

  it('has the counts measured in plan 01 section 1', () => assertWorkbookShape(real));

  it('resolves theme colour 9 to #46bdc6', () => {
    const karam = real.sheets.find((s) => s.gid === 2044667540)!;
    expect(karam.cells.filter((c) => c.bg === '#46bdc6').length).toBeGreaterThan(100);
  });

  it('every named-range link points at an existing named range', () => {
    const names = new Set(real.namedRanges.map((n) => n.id));
    const targets = real.sheets.flatMap((s) => s.cells).filter((c) => c.link?.startsWith('#rangeid='));
    for (const c of targets) expect(names.has(c.link!.slice('#rangeid='.length))).toBe(true);
  });

  describe.skipIf(!existsSync(PSEUDO))('pseudonymised snapshot', () => {
    const pseudo = JSON.parse(readFileSync(PSEUDO, 'utf8')) as GridSnapshot;

    it('keeps the same structure and counts', () => {
      assertWorkbookShape(pseudo);
      expect(pseudo.sheets.map((s) => [s.gid, s.cells.length, s.merges.length])).toEqual(real.sheets.map((s) => [s.gid, s.cells.length, s.merges.length]));
    });

    it('keeps links resolvable after renaming named ranges', () => {
      const names = new Set(pseudo.namedRanges.map((n) => n.id.toLowerCase()));
      for (const c of pseudo.sheets.flatMap((s) => s.cells)) {
        if (c.link?.startsWith('#rangeid=')) expect(names.has(c.link.slice(9).toLowerCase())).toBe(true);
        if (c.link?.startsWith('http')) expect(names.has(c.link.replace(/^https?:\/\//, '').replace(/\/$/, '').toLowerCase())).toBe(true);
      }
    });

    it('contains none of the 200 most frequent real name tokens', () => {
      const counts = new Map<string, number>();
      for (const sh of real.sheets) {
        if (FAMILY_TAB_FILLED[sh.gid] === undefined) continue;
        for (const c of sh.cells) {
          if (c.r < 2 || !c.bg || !c.v) continue;
          for (const m of c.v.matchAll(/\p{Script=Latin}+/gu)) {
            const w = m[0].toLowerCase();
            if (w.length >= 2) counts.set(w, (counts.get(w) ?? 0) + 1);
          }
        }
      }
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 200).map(([w]) => w);
      const pseudoVocab = realVocabularyOf(pseudo).all;
      const leaked = top.filter((w) => pseudoVocab.has(w));
      expect(leaked.length).toBe(0);
    });
  });
});

describe('notes exported from Google Sheets comment threads', () => {
  const boilerplate =
    '[Threaded comment]\nYour version of Excel allows you to read this threaded comment; however, any edits to it will get removed if the file is opened in a newer version of Excel. Learn more: https://go.microsoft.com/fwlink/?linkid=870924\nComment:\n';

  it('drops the Excel boilerplate, mentions and assignee emails', () => {
    expect(withoutCommentNoise(`${boilerplate}\t@elian.q@example.com \nPlease check the date\nAssigned to elian.q@example.com\n`)).toBe('Please check the date\n');
  });

  it('keeps comment text written on the same line as a mention', () => {
    expect(withoutCommentNoise(`${boilerplate}\t@mara@example.org is she the daughter of Elian?`)).toBe('\t is she the daughter of Elian?');
    expect(withoutCommentNoise('see her cousin @mara@example.org')).toBe('see her cousin');
  });

  it('leaves an ordinary note unchanged, blank lines included', () => {
    expect(withoutCommentNoise('B 1920\n\nS Mara\nN lives in Beirut')).toBe('B 1920\n\nS Mara\nN lives in Beirut');
  });

  it('empties a note that was only a mention', () => {
    expect(withoutCommentNoise(`${boilerplate}\t@elian.q@example.com\nAssigned to elian.q@example.com`)).toBe('');
  });
});
