import { parseWorkbook } from '../src/shared/parse/index';
import type { Model, Person } from '../src/shared/model';
import { familyTab, snapshot, namedRange, FEMALE, MALE, PRIEST, NUN } from './helpers/grid';

const NOW = new Date('2026-12-12T00:00:00Z');
const GID = 111;

function parse(cells: Parameters<typeof familyTab>[2], merges: string[] = [], extra: { ranges?: ReturnType<typeof namedRange>[]; tabs?: ReturnType<typeof familyTab>[] } = {}) {
  const snap = snapshot([familyTab(GID, 'Fam', cells, merges), ...(extra.tabs ?? [])], extra.ranges ?? []);
  return parseWorkbook(snap, { now: NOW }).model;
}

const at = (m: Model, a1: string, gid = GID): Person => {
  const p = m.people.find((x) => x.cell?.a1 === a1 && x.cell?.gid === gid);
  if (!p) throw new Error(`no person at ${a1}`);
  return p;
};
const issuesAt = (m: Model, a1: string) => (m.issues ?? []).filter((i) => i.a1 === a1).map((i) => i.code);
const codes = (m: Model) => (m.issues ?? []).map((i) => i.code);

describe('tabs', () => {
  it('detects a family tab and ignores AN, T, Sheet14 and tabs without a legend', () => {
    const fam = familyTab(GID, 'Fam', { A2: 'Root' }, []);
    const an = { ...familyTab(0, 'AN', { A2: 'X' }), gid: 0 };
    const plain = { gid: 5, title: 'Notes', index: 0, cells: [{ r: 2, c: 1, v: 'hello' }], merges: [] };
    const m = parseWorkbook(snapshot([fam, an, plain]), { now: NOW }).model;
    expect(m.families.map((f) => f.id)).toEqual(['f111']);
    expect(m.ignoredTabs!.map((t) => t.gid).sort()).toEqual([0, 5]);
  });
});

describe('structure', () => {
  it('children are the cells of the next column inside the parent block', () => {
    const m = parse({ A2: 'Root', B2: 'Kid1', B3: 'Kid2', C3: 'Grand' }, ['A2:A5']);
    const root = at(m, 'A2');
    expect(root.childIds.map((id) => m.people.find((p) => p.id === id)!.name.primary)).toEqual(['Kid1', 'Kid2']);
    expect(at(m, 'C3').parentId).toBe(at(m, 'B3').id);
    expect(at(m, 'C3').generation).toBe(2);
  });

  it('an unmerged parent with one child on the same row', () => {
    const m = parse({ A2: 'Root', B2: 'Only' });
    expect(at(m, 'B2').parentId).toBe(at(m, 'A2').id);
  });

  it('empty rows inside a block mean nothing', () => {
    const m = parse({ A2: 'Root', B2: 'Kid1', B6: 'Kid2' }, ['A2:A8']);
    expect(at(m, 'A2').childIds).toHaveLength(2);
  });

  it('a child overflowing its parent block is an error but stays attached', () => {
    const m = parse({ A2: 'Root', B3: 'Kid' }, ['A2:A4', 'B3:B6']);
    expect(issuesAt(m, 'B3')).toContain('STRUCT_OVERFLOW');
    expect(at(m, 'B3').parentId).toBe(at(m, 'A2').id);
  });

  it('skipped generation column is a warning', () => {
    const m = parse({ A2: 'Root', C3: 'Skip' }, ['A2:A4']);
    expect(issuesAt(m, 'C3')).toContain('STRUCT_SKIP');
    expect(at(m, 'C3').parentId).toBe(at(m, 'A2').id);
  });

  it('a person with no ancestor outside column A is an orphan root', () => {
    const m = parse({ A2: 'Root', B20: 'Lost' });
    expect(issuesAt(m, 'B20')).toContain('STRUCT_ORPHAN');
    expect(at(m, 'B20').parentId).toBeUndefined();
  });

  it('overlapping blocks in a column', () => {
    const m = parse({ A2: 'Root', B2: 'One', B3: 'Two' }, ['A2:A9', 'B3:B5', 'B2:B4']);
    expect(codes(m)).toContain('STRUCT_OVERLAP');
  });

  it('a horizontal merge is reported', () => {
    const m = parse({ A2: 'Root', B2: 'Wide' }, ['A2:A3', 'B2:C2']);
    expect(issuesAt(m, 'B2')).toContain('MERGE_HORIZONTAL');
  });
});

describe('cells', () => {
  it('a coloured empty cell is an unnamed person', () => {
    const m = parse({ A2: 'Root', B2: { v: '' } }, ['A2:A3']);
    expect(at(m, 'B2').unnamed).toBe(true);
    expect(issuesAt(m, 'B2')).toContain('NAME_EMPTY');
  });

  it('a named cell with a note and no fill is a person of unknown sex', () => {
    const m = parse({ A2: 'Root', B2: { v: 'Plain', bg: null, note: 'B 1900' } }, ['A2:A3']);
    const p = at(m, 'B2');
    expect(p.sex).toBe('U');
    expect(issuesAt(m, 'B2')).toContain('COLOUR_MISSING');
  });

  it('text without fill or note is a side note of the person on its left', () => {
    const m = parse({ A2: 'Root', C2: { v: 'Wife Name 1900', bg: null } }, ['A2:A3']);
    expect(at(m, 'A2').annotations).toEqual(['Wife Name 1900']);
    expect(issuesAt(m, 'C2')).toContain('CELL_SIDE_NOTE');
    expect(m.people.some((p) => p.cell?.a1 === 'C2')).toBe(false);
  });

  it('names separated by $ are flagged', () => {
    const m = parse({ A2: 'Root', C2: { v: 'One $ Two', bg: null } }, ['A2:A3']);
    expect(issuesAt(m, 'C2')).toContain('NAME_MULTI');
  });

  it('a person without a note', () => {
    const m = parse({ A2: 'Root', B2: { v: 'Bare', note: '' } }, ['A2:A3']);
    expect(issuesAt(m, 'B2')).toContain('NOTE_MISSING');
  });
});

describe('colours', () => {
  it('legend colours give sex and role', () => {
    const m = parse({ A2: 'Root', B2: { v: 'Her', bg: FEMALE }, B3: { v: 'Fr', bg: PRIEST }, B4: { v: 'Sr', bg: NUN } }, ['A2:A5']);
    expect(at(m, 'A2').sex).toBe('M');
    expect(at(m, 'B2').sex).toBe('F');
    expect(at(m, 'B3')).toMatchObject({ sex: 'M', role: 'priest' });
    expect(at(m, 'B4')).toMatchObject({ sex: 'F', role: 'nun' });
  });

  it('a shade outside the legend is classified by hue and listed', () => {
    const m = parse({ A2: 'Root', B2: { v: 'Blue', bg: '#9fc5e8' }, B3: { v: 'Pink', bg: '#d5a6bd' } }, ['A2:A4']);
    expect(at(m, 'B2').sex).toBe('M');
    expect(at(m, 'B3').sex).toBe('F');
    expect(issuesAt(m, 'B2')).toContain('COLOUR_NOT_IN_LEGEND');
  });

  it('an unknown colour leaves sex unknown', () => {
    const m = parse({ A2: 'Root', B2: { v: 'Green', bg: '#d9ead3' } }, ['A2:A3']);
    expect(at(m, 'B2').sex).toBe('U');
    expect(issuesAt(m, 'B2')).toEqual(expect.arrayContaining(['COLOUR_UNKNOWN', 'COLOUR_NOT_IN_LEGEND']));
  });
});

describe('names and notes', () => {
  it('two names separated by a line break and a slash', () => {
    const m = parse({ A2: 'Root', B2: 'First\n/Second' }, ['A2:A3']);
    expect(at(m, 'B2').name).toMatchObject({ primary: 'First', alternates: ['Second'] });
  });

  it('a year typed after the name moves to the birth', () => {
    const m = parse({ A2: 'Root', B2: 'Named 1897' }, ['A2:A3']);
    expect(at(m, 'B2').name.primary).toBe('Named');
    expect(at(m, 'B2').birth?.year).toBe(1897);
  });

  it('a note with S1 and S2 gives two ordered unions', () => {
    const m = parse({ A2: { v: 'Root', note: 'B 1850\nS1 Alpha Beta (Hasroun)\nS2 Gamma Delta 1860 no offspring\nE Sydney AU\nN two wives' } }, ['A2:A3']);
    const root = at(m, 'A2');
    const us = root.unionIds.map((id) => m.unions.find((u) => u.id === id)!);
    expect(us.map((u) => [u.order, u.partnerName])).toEqual([
      [1, 'Alpha Beta'],
      [2, 'Gamma Delta'],
    ]);
    expect(us[0].partnerOrigin).toBe('Hasroun');
    expect(us[1]).toMatchObject({ partnerBirthYear: 1860, comment: 'no offspring' });
    expect(root.emigration).toEqual({ text: 'Sydney AU', country: 'Australia' });
    expect(root.noteLines!.map((l) => l.kind)).toEqual(['birthDeath', 'spouse', 'spouse', 'emigration', 'note']);
  });

  it('a note with only B, a full date, a register entry and a death word', () => {
    const m = parse({ A2: 'Root', B2: { v: 'Dated', note: 'B 17/02/1935' }, B3: { v: 'Reg', note: 'B 1896/375   D Young' } }, ['A2:A4']);
    expect(at(m, 'B2').birth).toMatchObject({ year: 1935, month: 2, day: 17 });
    expect(at(m, 'B3').birth).toMatchObject({ year: 1896, registerEntry: '375', text: '1896' });
    expect(at(m, 'B3')).toMatchObject({ deceased: true, death: { diedYoung: true } });
  });

  it('a free first line is kept and reported', () => {
    const m = parse({ A2: { v: 'Root', note: 'Nickname here\nB 1900' } }, ['A2:A3']);
    expect(at(m, 'A2').noteLines![0]).toEqual({ kind: 'other', text: 'Nickname here' });
    expect(issuesAt(m, 'A2')).toContain('NOTE_UNKNOWN_LINE');
  });

  it('an unparsed birth value with digits is reported', () => {
    const m = parse({ A2: { v: 'Root', note: 'B 12-ish' } }, ['A2:A3']);
    expect(issuesAt(m, 'A2')).toContain('DATE_UNPARSED');
  });

  it('a removed asterisk is reported', () => {
    const m = parse({ A2: { v: 'Root*', note: 'B 1900' } }, ['A2:A3']);
    expect(at(m, 'A2').name.primary).toBe('Root');
    expect(issuesAt(m, 'A2')).toContain('TEXT_CHAR_REMOVED');
  });
});

describe('siblings and ids', () => {
  it('children are displayed by birth year where known', () => {
    const m = parse(
      { A2: 'Root', B2: { v: 'Late', note: 'B 1910' }, B3: { v: 'Nodate' }, B4: { v: 'Early', note: 'B 1900' } },
      ['A2:A5'],
    );
    const names = at(m, 'A2').childIds.map((id) => m.people.find((p) => p.id === id)!.name.primary);
    expect(names).toEqual(['Early', 'Nodate', 'Late']);
  });

  it('same-name siblings get ordinals and an issue', () => {
    const m = parse({ A2: 'Root', B2: 'Twin', B3: 'Twin' }, ['A2:A4']);
    expect(at(m, 'B2').key).not.toBe(at(m, 'B3').key);
    expect(issuesAt(m, 'B3')).toContain('DUP_SIBLING_NAME');
  });

  it('ids have the documented shape and keys are 12 base32 characters', () => {
    const m = parse({ A2: 'Root' });
    expect(at(m, 'A2').id).toMatch(/^p[a-z2-7]{7}$/);
    expect(at(m, 'A2').key).toMatch(/^[a-z2-7]{12}$/);
  });
});

describe('links between families', () => {
  const husbandTab = (gid: number) =>
    familyTab(gid, 'Other', {
      A2: { v: 'Hfather' },
      B2: { v: 'Husband', note: 'B 1890\nS Wifey Root Fam' },
      C2: { v: 'Child' },
      B5: { v: 'Brother' },
    }, ['A2:A6', 'B2:B4']);

  it('a named-range link connects wife and husband in one union', () => {
    const m = parse(
      { A2: 'Root', B2: { v: 'Wifey', bg: FEMALE, note: 'S Husband Hfather Other', link: '#rangeid=Husband_Hfather_Other' } },
      ['A2:A3'],
      { tabs: [husbandTab(222)], ranges: [namedRange('Husband_Hfather_Other', 222, 'B2:B4')] },
    );
    const wife = at(m, 'B2');
    const husband = at(m, 'B2', 222);
    const shared = m.unions.find((u) => u.partnerId === wife.id)!;
    expect(shared).toMatchObject({ personId: husband.id, resolvedBy: 'namedRange', confidence: 'high' });
    expect(wife.unionIds).toEqual([shared.id]);
    expect(at(m, 'C2', 222).parentUnionId).toBe(shared.id);
    expect(husband.anchors).toEqual(['Husband_Hfather_Other']);
  });

  it('a mistyped link is resolved and reported', () => {
    const m = parse(
      { A2: 'Root', B2: { v: 'Wifey', bg: FEMALE, note: 'S Husband', link: 'http://husband_hfather_other/' } },
      ['A2:A3'],
      { tabs: [husbandTab(222)], ranges: [namedRange('Husband_Hfather_Other', 222, 'B2:B4')] },
    );
    expect(issuesAt(m, 'B2')).toContain('LINK_AS_URL');
    expect(m.unions.some((u) => u.partnerId === at(m, 'B2').id)).toBe(true);
  });

  it('a stale literal link is rescued by name when unique', () => {
    const m = parse(
      { A2: 'Root', B2: { v: 'Wifey', bg: FEMALE, note: 'S Husband Hfather', link: '#gid=222&range=B6:B7' } },
      ['A2:A3'],
      { tabs: [husbandTab(222)] },
    );
    expect(issuesAt(m, 'B2')).toContain('LINK_RESCUED');
    expect(m.unions.find((u) => u.partnerId === at(m, 'B2').id)?.personId).toBe(at(m, 'B2', 222).id);
  });

  it('a stale literal link with no match stays unresolved', () => {
    const m = parse(
      { A2: 'Root', B2: { v: 'Wifey', bg: FEMALE, note: 'S Nobody Known', link: '#gid=222&range=D40' } },
      ['A2:A3'],
      { tabs: [husbandTab(222)] },
    );
    expect(issuesAt(m, 'B2')).toContain('LINK_STALE');
    expect(m.unions.some((u) => u.partnerId === at(m, 'B2').id)).toBe(false);
  });

  it('a named range that does not cover one person is reported', () => {
    const m = parse({ A2: 'Root', B2: 'Kid' }, ['A2:A4'], { ranges: [namedRange('Odd_Range', GID, 'B2:B5')] });
    expect(codes(m)).toContain('RANGE_SPAN');
  });
});

describe('mothers', () => {
  it('children of a man with two wives go to the first, marked inferred', () => {
    const m = parse({ A2: { v: 'Root', note: 'S1 First Wife\nS2 Second Wife' }, B2: 'Kid' }, ['A2:A3']);
    const root = at(m, 'A2');
    expect(at(m, 'B2')).toMatchObject({ parentUnionId: root.unionIds[0], parentUnionInferred: true });
    expect(issuesAt(m, 'A2')).toContain('MOTHER_INFERRED');
  });

  it('one union means no inference', () => {
    const m = parse({ A2: { v: 'Root', note: 'S Only Wife' }, B2: 'Kid' }, ['A2:A3']);
    expect(at(m, 'B2').parentUnionInferred).toBeUndefined();
    expect(at(m, 'B2').parentUnionId).toBe(at(m, 'A2').unionIds[0]);
  });
});

describe('robustness', () => {
  it('never throws on an empty or strange snapshot', () => {
    expect(() => parseWorkbook(snapshot([]), { now: NOW })).not.toThrow();
    const weird = familyTab(GID, 'Fam', { A2: { v: '??', note: '\n\nB\nS 1 x 2 y\nD\n' }, B2: { v: '/', link: '#gid=999&range=ZZ1' } }, ['A2:A3']);
    expect(() => parseWorkbook(snapshot([weird]), { now: NOW })).not.toThrow();
  });

  it('owner fields are present on the full model', () => {
    const m = parse({ A2: 'Root' });
    expect(at(m, 'A2').cell).toMatchObject({ gid: GID, a1: 'A2' });
    expect(at(m, 'A2').colour).toBe(MALE);
    expect(m.spreadsheetId).toBe('test');
  });
});
