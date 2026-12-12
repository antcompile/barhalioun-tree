import { existsSync, readFileSync } from 'node:fs';
import { parseWorkbook } from '../src/shared/parse/index';
import { resolveTombstone, type Registry } from '../src/shared/parse/ids';
import type { GridSnapshot, SheetGrid } from '../src/shared/grid';
import type { Model, Person } from '../src/shared/model';
import { familyTab, snapshot } from './helpers/grid';

const FILE = 'test/fixtures/pseudo/snapshot.json';
const NOW = new Date('2026-12-12T00:00:00Z');
const LATER = new Date('2026-12-20T00:00:00Z');

const clone = (s: GridSnapshot): GridSnapshot => JSON.parse(JSON.stringify(s));
const idsByKey = (m: Model) => new Map(m.people.map((p) => [`${p.cell!.gid}:${p.cell!.row}:${p.cell!.col}`, p.id]));
const allIds = (m: Model) => m.people.map((p) => p.id).sort();

function largestTab(s: GridSnapshot, m: Model): SheetGrid {
  const gid = Number([...m.families].sort((a, b) => b.personCount - a.personCount)[0].id.slice(1));
  return s.sheets.find((x) => x.gid === gid)!;
}

function insertRows(s: GridSnapshot, gid: number, at: number, n: number) {
  const sheet = s.sheets.find((x) => x.gid === gid)!;
  for (const c of sheet.cells) if (c.r >= at) c.r += n;
  for (const m of sheet.merges) {
    if (m.r1 >= at) m.r1 += n;
    if (m.r2 >= at) m.r2 += n;
  }
  for (const r of s.namedRanges)
    if (r.gid === gid) {
      if (r.r1 >= at) r.r1 += n;
      if (r.r2 >= at) r.r2 += n;
    }
}

const cellOf = (s: GridSnapshot, p: Person) => s.sheets.find((x) => x.gid === p.cell!.gid)!.cells.find((c) => c.r === p.cell!.row && c.c === p.cell!.col)!;

function descendants(m: Model, p: Person): Person[] {
  const byId = new Map(m.people.map((x) => [x.id, x]));
  const out: Person[] = [];
  const walk = (x: Person) => x.childIds.forEach((id) => (out.push(byId.get(id)!), walk(byId.get(id)!)));
  walk(p);
  return out;
}

describe.skipIf(!existsSync(FILE))('stable ids across sheet edits', () => {
  const base: GridSnapshot = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : (undefined as never);
  let first: Model;
  let registry: Registry;

  beforeAll(() => {
    ({ model: first, registry } = parseWorkbook(base, { now: NOW }));
  });

  const again = (s: GridSnapshot) => parseWorkbook(s, { now: LATER, registry });

  it('is deterministic without a registry', () => {
    expect(allIds(parseWorkbook(base, { now: NOW }).model)).toEqual(allIds(first));
  });

  it('inserting 5 rows in the middle of a tab keeps every id', () => {
    const s = clone(base);
    const tab = largestTab(s, first);
    insertRows(s, tab.gid, 200, 5);
    expect(allIds(again(s).model)).toEqual(allIds(first));
  });

  it('renaming a tab keeps every id', () => {
    const s = clone(base);
    largestTab(s, first).title = 'Renamed tab';
    expect(allIds(again(s).model)).toEqual(allIds(first));
  });

  it('renaming a person who owns a named range keeps the id', () => {
    const p = first.people.find((x) => x.anchors?.length && x.childIds.length === 0 && !x.birth)!;
    const s = clone(base);
    cellOf(s, p).v = 'Renamedanchor';
    const m = again(s).model;
    expect(m.people.find((x) => x.name.primary === 'Renamedanchor')!.id).toBe(p.id);
  });

  it('renaming a person with a birth value keeps the id', () => {
    const p = first.people.find((x) => x.birth?.text && x.parentId && !x.anchors?.length && x.childIds.length === 0)!;
    const s = clone(base);
    cellOf(s, p).v = 'Renamedborn';
    const m = again(s).model;
    expect(m.people.find((x) => x.name.primary === 'Renamedborn')!.id).toBe(p.id);
  });

  it('renaming an ancestor with at least 50 descendants keeps all their ids', () => {
    const p = first.people.find((x) => x.parentId && descendants(first, x).length >= 50 && x.birth?.text)!;
    const before = [p, ...descendants(first, p)].map((x) => x.id).sort();
    const s = clone(base);
    cellOf(s, p).v = 'Renamedancestor';
    const m = again(s).model;
    const q = m.people.find((x) => x.name.primary === 'Renamedancestor')!;
    expect([q, ...descendants(m, q)].map((x) => x.id).sort()).toEqual(before);
  });

  it('renaming a leaf with no birth and no anchor gives a new id and a tombstone to the parent', () => {
    const byId = new Map(first.people.map((x) => [x.id, x]));
    const p = first.people.find(
      (x) => x.parentId && x.childIds.length === 0 && !x.birth && !x.anchors?.length && !x.unnamed && byId.get(x.parentId!)!.childIds.length > 1,
    )!;
    const s = clone(base);
    cellOf(s, p).v = 'Renamedleaf';
    const { model, registry: next } = again(s);
    const q = model.people.find((x) => x.name.primary === 'Renamedleaf')!;
    expect(q.id).not.toBe(p.id);
    expect(next.entries[p.id].tombstone).toBe(true);
    expect(resolveTombstone(next, p.id)).toEqual({ id: p.parentId, redirected: true });
  });

  it('moving a branch to another parent keeps ids when name and birth are unique', () => {
    const tab = largestTab(base, first);
    const nameBirth = (x: Person) => `${x.name.folded}|${x.birth?.text}`;
    const counts = new Map<string, number>();
    for (const x of first.people) if (x.birth?.text) counts.set(nameBirth(x), (counts.get(nameBirth(x)) ?? 0) + 1);
    const leaf = first.people.find(
      (x) => x.cell!.gid === tab.gid && x.generation >= 2 && x.childIds.length === 0 && x.birth?.registerEntry && counts.get(nameBirth(x)) === 1 && x.cell!.row === x.cell!.rowEnd,
    )!;
    const s = clone(base);
    const sheet = s.sheets.find((x) => x.gid === tab.gid)!;
    const c = cellOf(s, leaf);
    const newRow = 2000;
    const otherRoot = first.people.find((x) => x.cell!.gid !== tab.gid && x.generation === 0)!;
    const otherSheet = s.sheets.find((x) => x.gid === otherRoot.cell!.gid)!;
    sheet.cells = sheet.cells.filter((x) => x !== c);
    otherSheet.merges = otherSheet.merges.map((m) => (m.r1 === otherRoot.cell!.row && m.c1 === otherRoot.cell!.col ? { ...m, r2: newRow } : m));
    if (!otherSheet.merges.some((m) => m.r1 === otherRoot.cell!.row && m.c1 === 1)) otherSheet.merges.push({ r1: otherRoot.cell!.row, c1: 1, r2: newRow, c2: 1 });
    otherSheet.cells.push({ ...c, r: newRow, c: 2 });
    const m = again(s).model;
    const moved = m.people.find((x) => x.cell!.gid === otherSheet.gid && x.cell!.row === newRow)!;
    expect(moved.id).toBe(leaf.id);
  });

  it('swapping two same-name siblings swaps their ids', () => {
    const tab = (first: string, second: string) =>
      snapshot([familyTab(7, 'Fam', { A2: 'Root', B2: { v: 'Twin', note: first }, B3: { v: 'Twin', note: second } }, ['A2:A4'])]);
    const before = parseWorkbook(tab('B 1900', 'B 1910'), { now: NOW });
    const after = parseWorkbook(tab('B 1910', 'B 1900'), { now: LATER, registry: before.registry }).model;
    const idAt = (m: Model, a1: string) => m.people.find((x) => x.cell!.a1 === a1 && x.cell!.gid === 7)!.id;
    expect(idAt(after, 'B2')).toBe(idAt(before.model, 'B2'));
    expect(idAt(after, 'B3')).toBe(idAt(before.model, 'B3'));
    const born1900 = (m: Model) => m.people.find((x) => x.birth?.year === 1900 && x.cell!.gid === 7)!.id;
    expect(born1900(after)).not.toBe(born1900(before.model));
    expect(after.issues!.some((i) => i.code === 'DUP_SIBLING_NAME')).toBe(true);
  });
});
