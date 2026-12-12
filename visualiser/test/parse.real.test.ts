import { existsSync, readFileSync } from 'node:fs';
import { parseWorkbook } from '../src/shared/parse/index';
import { readLinksTab } from '../src/shared/parse/linksTab';
import type { GridSnapshot } from '../src/shared/grid';
import type { Model } from '../src/shared/model';

const FILE = 'test/fixtures/real/snapshot.json';
const LINKS_GID = 1017195745;

describe.skipIf(!existsSync(FILE))('parser on the real workbook', () => {
  let snap: GridSnapshot;
  let model: Model;
  const count = (code: string) => model.issues!.filter((i) => i.code === code).length;

  beforeAll(() => {
    snap = JSON.parse(readFileSync(FILE, 'utf8'));
    model = parseWorkbook(snap, { now: new Date('2026-12-12T00:00:00Z') }).model;
  });

  it('families, people and roots', () => {
    expect(model.families).toHaveLength(10);
    expect(model.people.filter((p) => p.colour)).toHaveLength(2038);
    expect(model.people).toHaveLength(2042);
    expect(count('COLOUR_MISSING')).toBe(4);
    expect(model.families.reduce((n, f) => n + f.rootIds.length, 0)).toBe(12);
  });

  it('generation histogram', () => {
    const depth: number[] = [];
    for (const p of model.people.filter((x) => x.colour)) depth[p.generation] = (depth[p.generation] ?? 0) + 1;
    expect(depth).toEqual([12, 46, 154, 250, 402, 515, 470, 153, 36]);
  });

  it('people facts of section 1', () => {
    expect(model.people.filter((p) => p.sex === 'F' && p.childIds.length)).toHaveLength(31);
    expect(model.people.filter((p) => p.unnamed)).toHaveLength(22);
    expect(count('COLOUR_UNKNOWN')).toBe(1);
    expect(count('STRUCT_ORPHAN') + count('STRUCT_OVERFLOW') + count('STRUCT_OVERLAP')).toBe(0);
    expect(count('STRUCT_MERGE_MISMATCH')).toBe(0);
  });

  it('colours outside the legend: 269 cells in 6 colours', () => {
    const issues = model.issues!.filter((i) => i.code === 'COLOUR_NOT_IN_LEGEND');
    expect(issues).toHaveLength(269);
    expect(new Set(issues.map((i) => i.detail!.colour)).size).toBe(6);
  });

  it('every person cell link ends resolved, rescued or stale', () => {
    const outcome: Record<string, number> = {};
    for (const sheet of snap.sheets)
      for (const c of sheet.cells) {
        if (!c.link || c.r < 2) continue;
        const p = model.people.find((x) => x.cell!.gid === sheet.gid && x.cell!.row === c.r && x.cell!.col === c.c);
        if (!p) continue;
        const kind = c.link.startsWith('#rangeid=') ? 'named' : c.link.startsWith('#gid=') ? 'literal' : 'url';
        const codes = model.issues!.filter((i) => i.personId === p.id && i.code.startsWith('LINK_')).map((i) => i.code);
        const linked = model.unions.some((u) => u.partnerId && (u.personId === p.id || u.partnerId === p.id));
        const key = `${kind}:${codes.filter((x) => x !== 'LINK_AS_URL').join('+') || 'ok'}:${linked ? 'linked' : 'unlinked'}`;
        outcome[key] = (outcome[key] ?? 0) + 1;
      }
    expect(outcome).toEqual({
      'named:ok:linked': 89,
      'named:LINK_RESCUED:linked': 2,
      'url:ok:linked': 4,
      'literal:ok:linked': 1,
      'literal:LINK_RESCUED:linked': 10,
      'literal:LINK_STALE:unlinked': 10,
    });
    expect(count('LINK_AS_URL')).toBe(4);
  });

  it('branches from the Links tab, with no register number in the model', () => {
    const links = readLinksTab(snap.sheets.find((s) => s.gid === LINKS_GID)!);
    expect(links.arabicLabelCount).toBe(50);
    expect(model.branches).toHaveLength(41);
    expect(model.branches.filter((b) => b.labelAr)).toHaveLength(32);
    expect(model.branches.filter((b) => b.linked)).toHaveLength(35);
    for (const b of model.branches) expect(Object.keys(b).sort()).toEqual(expect.arrayContaining(['labelEn', 'linked']));
    expect(JSON.stringify(model.branches)).not.toMatch(/"register|"r#|official/i);
  });

  it('ids and person keys are unique', () => {
    expect(new Set(model.people.map((p) => p.id)).size).toBe(model.people.length);
    expect(new Set(model.people.map((p) => p.key)).size).toBe(model.people.length);
  });

  it('duplicate sibling names', () => {
    expect(count('DUP_SIBLING_NAME')).toBe(33);
  });
});
