import type { GridSnapshot, SheetGrid } from '../grid';
import type { DateInfo, DeathInfo, Family, Model, Person, Union, Branch, NoteLine } from '../model';
import { sanitise, removedMarkup } from '../text/sanitise';
import { k1Words } from '../search/keys';
import { pathKey, personKey, segmentName } from '../search/personKey';
import { countryOf } from '../search/countries';
import { normaliseHex } from '../colour';
import { IssueSink } from './issues';
import { tabRole } from './detectTabs';
import { classifyColour, readTabLegend, sexAndRole, workbookColourTable, type TabLegend } from './legend';
import { classifyCells, type PersonCell } from './cells';
import { resolveStructure, ColumnIndex } from './structure';
import { parseName, splitOrNames, type ParsedName } from './name';
import { parseNote, type ParsedNote } from './note';
import { parseDateValue, parseDeath } from './dates';
import { parseSpouseEntries, type SpouseEntry } from './unions';
import { orderSiblings } from './siblings';
import { assignIds, type Registry, type IdCandidate } from './ids';
import { NamedRanges, readLink, nameAppearsIn, firstTwoNameTokens, sameWord } from './links';
import { readLinksTab } from './linksTab';
import { attributeMothers } from './mothers';
import { readAbout } from './about';
import { buildNamesAr, readNamesArRows, arabicFor, type NamesAr } from '../names/namesAr';

export type { Registry } from './ids';

export interface ParseOptions {
  registry?: Registry;
  now?: Date;
}

export interface ParseResult {
  model: Model;
  registry: Registry;
}

interface Work {
  cell: PersonCell;
  gid: number;
  familyIndex: number;
  sheetOrder: number;
  parent?: Work;
  children: Work[];
  generation: number;
  name: ParsedName;
  note: ParsedNote;
  birth?: DateInfo;
  death?: DeathInfo;
  deceased: boolean;
  emigration?: { text: string; country?: string };
  spouses: SpouseEntry[];
  sex: 'M' | 'F' | 'U';
  role?: 'priest' | 'nun';
  colour?: string;
  annotations: string[];
  anchors: string[];
  segment: string;
  pathKey: string;
  id: string;
  key: string;
  unionIds: string[];
  parentUnionId?: string;
  parentUnionInferred?: boolean;
}

interface FamilyWork {
  sheet: SheetGrid;
  title: string;
  roots: Work[];
  people: Work[];
  columns: ColumnIndex;
  legend: TabLegend;
}

const cellKey = (gid: number, r: number, c: number) => `${gid}:${r}:${c}`;

function displayNameNames(w: Work): string[] {
  if (w.name.unnamed || w.name.unknown) return [];
  return [w.name.primary, ...w.name.alternates].filter(Boolean);
}

export function parseWorkbook(snapshot: GridSnapshot, opts: ParseOptions = {}): ParseResult {
  const now = opts.now ?? new Date();
  const currentYear = now.getUTCFullYear();
  const issues = new IssueSink();
  const ranges = new NamedRanges(snapshot.namedRanges);

  const roles = snapshot.sheets.map((s) => ({ sheet: s, role: tabRole(s) }));
  const familySheets = roles.filter((x) => x.role === 'family').map((x) => x.sheet);
  const ignoredTabs = roles
    .filter((x) => x.role === 'ignored' || x.role === 'readme')
    .map((x) => ({ gid: x.sheet.gid, title: sanitise(x.sheet.title) }));
  const namesArSheet = roles.find((x) => x.role === 'namesAr')?.sheet;
  const linksSheet = roles.find((x) => x.role === 'links')?.sheet;
  const about = readAbout(roles.find((x) => x.role === 'readme')?.sheet);

  const legends = familySheets.map((s) => readTabLegend(s));
  const colourTable = workbookColourTable(snapshot, legends);

  const all: Work[] = [];
  const byCell = new Map<string, Work>();
  const families: FamilyWork[] = [];

  familySheets.forEach((sheet, familyIndex) => {
    const gid = sheet.gid;
    const legend = legends[familyIndex];
    if (!legend.complete) issues.add('LEGEND_MISSING', gid, 'A1', 'Row 1 has no complete legend of four colours.');
    const { people: cells, annotations } = classifyCells(sheet);
    const { parentOf, roots } = resolveStructure(gid, cells, issues);
    const works = new Map<PersonCell, Work>();
    for (const pc of cells) {
      const w = buildWork(pc, familyIndex, legend, colourTable, currentYear, issues);
      w.sheetOrder = all.length;
      works.set(pc, w);
      all.push(w);
      byCell.set(cellKey(gid, pc.r, pc.c), w);
    }
    for (const pc of cells) {
      const parentCell = parentOf.get(pc);
      if (!parentCell) continue;
      const child = works.get(pc)!;
      const parent = works.get(parentCell)!;
      child.parent = parent;
      parent.children.push(child);
    }
    const family: FamilyWork = {
      sheet,
      title: sanitise(sheet.title),
      roots: roots.map((r) => works.get(r)!),
      people: cells.map((c) => works.get(c)!),
      columns: new ColumnIndex(cells),
      legend,
    };
    for (const w of family.people) w.children.sort((a, b) => a.cell.r - b.cell.r);
    families.push(family);
    attachAnnotations(family, annotations, gid, issues);
  });

  for (const f of families) {
    const visit = (w: Work, depth: number) => {
      w.generation = depth;
      for (const c of w.children) visit(c, depth + 1);
    };
    f.roots.forEach((r) => visit(r, 0));
  }

  for (const r of snapshot.namedRanges) {
    const w = byCell.get(cellKey(r.gid, r.r1, r.c1));
    if (w) w.anchors.push(sanitise(r.name));
    const isFamilyTab = families.some((f) => f.sheet.gid === r.gid);
    if (isFamilyTab && (!w || w.cell.rowEnd !== r.r2 || r.c1 !== r.c2))
      issues.add('RANGE_SPAN', r.gid, `${toA1Safe(r.r1, r.c1)}`, 'A named range does not cover exactly one person.', {
        personId: undefined,
        detail: { range: sanitise(r.name) },
      });
  }

  computePathKeys(families, issues);

  const candidates: IdCandidate[] = all.map((w) => ({
    pathKey: w.pathKey,
    segment: w.segment,
    parentIndex: w.parent ? w.parent.sheetOrder : undefined,
    sex: w.sex,
    birth: normaliseBirth(w),
    folded: k1Words(w.name.primary).join(' '),
    siblingIndex: w.parent ? w.parent.children.indexOf(w) : 0,
    childNames: w.children.map((c) => k1Words(c.name.primary).join(' ')),
    anchors: w.anchors.map((a) => a.toLowerCase()),
  }));
  const assigned = assignIds(candidates, opts.registry, now);
  all.forEach((w, i) => {
    w.id = assigned.ids[i];
    w.key = personKey(w.pathKey);
  });

  const unions = buildUnions(all);
  resolveLinks(all, byCell, ranges, unions, issues);
  resolveRangeStyleSpouses(all, byCell, ranges, unions);
  attributeAllMothers(all, issues);

  const namesAr = readNamesAr(namesArSheet, issues);
  const branches = readBranches(linksSheet, ranges, byCell, issues);

  const familiesOut: Family[] = families.map((f) => {
    const fam: Family = {
      id: `f${f.sheet.gid}`,
      title: f.title,
      rootIds: f.roots.map((r) => r.id),
      personCount: f.people.length,
    };
    const ar = arabicFor(namesAr, f.title.replace(/[\/_-]/g, ' '));
    if (ar) fam.titleAr = ar.text;
    return fam;
  });

  const people = families.flatMap((f) => preorder(f.roots)).map((w) => toPerson(w, families, namesAr));
  for (const u of unions.values()) {
    const ar = arabicFor(namesAr, u.partnerName);
    if (ar) u.partnerNameAr = ar.text;
  }

  const idByCell = new Map(all.map((w) => [cellKey(w.gid, w.cell.r, w.cell.c), w.id]));
  for (const issue of issues.list) {
    if (issue.personId) continue;
    const m = /^([A-Z]+)(\d+)$/.exec(issue.a1);
    if (!m) continue;
    const w = byCell.get(cellKey(issue.gid, Number(m[2]), lettersToColSafe(m[1])));
    if (w) issue.personId = idByCell.get(cellKey(w.gid, w.cell.r, w.cell.c));
  }

  const model: Model = {
    schemaVersion: 2,
    fieldSet: 'all',
    sourceStamp: snapshot.sourceStamp,
    generatedAt: now.toISOString(),
    families: familiesOut,
    people,
    unions: [...unions.values()],
    branches,
    issues: issues.list,
    ignoredTabs,
    spreadsheetId: snapshot.spreadsheetId,
    ...(about ? { about } : {}),
  };
  return { model, registry: assigned.registry };
}

function toA1Safe(r: number, c: number): string {
  let s = '';
  for (let n = c; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return `${s}${r}`;
}

function lettersToColSafe(letters: string): number {
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}

function buildWork(
  pc: PersonCell,
  familyIndex: number,
  legend: TabLegend,
  colourTable: ReturnType<typeof workbookColourTable>,
  currentYear: number,
  issues: IssueSink,
): Work {
  const gid = pc.gid;
  const name = parseName(pc.cell.v, currentYear);
  const note = parseNote(pc.cell.note);
  for (const or of note.orNames) for (const n of splitOrNames(or)) if (n !== name.primary && !name.alternates.includes(n)) name.alternates.push(n);

  let sex: Work['sex'] = 'U';
  let role: Work['role'];
  const colour = normaliseHex(pc.cell.bg);
  if (colour) {
    const verdict = classifyColour(colour, legend, colourTable);
    ({ sex, role } = sexAndRole(verdict.cls));
    if (!verdict.inTabLegend)
      issues.add('COLOUR_NOT_IN_LEGEND', gid, pc.a1, 'The fill colour is not one of the legend colours of this tab.', {
        detail: { colour },
      });
    if (!verdict.cls) issues.add('COLOUR_UNKNOWN', gid, pc.a1, 'The fill colour matches no legend and no hue rule.', { detail: { colour } });
  } else {
    issues.add('COLOUR_MISSING', gid, pc.a1, 'A named cell with a note has no fill colour.');
  }

  if (name.unnamed) issues.add('NAME_EMPTY', gid, pc.a1, 'A coloured cell has no name.');
  if (pc.cell.v?.includes('$')) issues.add('NAME_MULTI', gid, pc.a1, 'Several names are separated by $ in one cell.');
  if (!pc.cell.note?.trim()) issues.add('NOTE_MISSING', gid, pc.a1, 'This person has no note.');
  if (removedMarkup(pc.cell.v) || removedMarkup(pc.cell.note))
    issues.add('TEXT_CHAR_REMOVED', gid, pc.a1, 'An asterisk or a heading marker was removed from the displayed text.');
  for (const line of note.unknownLines)
    issues.add('NOTE_UNKNOWN_LINE', gid, pc.a1, 'A note line starts with no known letter.', { detail: { line } });

  let birth: DateInfo | undefined;
  if (note.birth) {
    const parsed = parseDateValue(sanitise(note.birth), currentYear);
    birth = parsed.info;
    if (parsed.unparsedDigits) issues.add('DATE_UNPARSED', gid, pc.a1, 'A birth value has digits but no known date shape.', { detail: { value: sanitise(note.birth) } });
  } else if (name.trailingYear) {
    birth = { text: String(name.trailingYear), year: name.trailingYear };
  }
  let death: DeathInfo | undefined;
  if (note.death) {
    const parsed = parseDeath(sanitise(note.death), currentYear);
    death = parsed.info;
    if (parsed.unparsedDigits) issues.add('DATE_UNPARSED', gid, pc.a1, 'A death value has digits but no known date shape.', { detail: { value: sanitise(note.death) } });
  }

  let emigration: Work['emigration'];
  if (note.emigration) {
    const country = countryOf(note.emigration);
    emigration = { text: note.emigration };
    if (country) emigration.country = country.en;
    else {
      issues.add('EMIGRATION_UNMAPPED', gid, pc.a1, 'The emigration text maps to no known country.', { detail: { text: note.emigration } });
      if (!note.spouses.length && /^[A-Z][a-z]+(\s+[A-Z][a-z]+)+$/.test(note.emigration))
        issues.add('NOTE_FIELD_SUSPECT', gid, pc.a1, 'The emigration line looks like a person name.', { detail: { text: note.emigration } });
    }
  }

  return {
    cell: pc,
    gid,
    familyIndex,
    sheetOrder: 0,
    children: [],
    generation: 0,
    name,
    note,
    birth,
    death,
    deceased: !!note.death,
    emigration,
    spouses: parseSpouseEntries(note.spouses),
    sex,
    role,
    colour,
    annotations: [],
    anchors: [],
    segment: '',
    pathKey: '',
    id: '',
    key: '',
    unionIds: [],
  };
}

function attachAnnotations(
  family: { people: Work[]; columns: ColumnIndex },
  annotations: { r: number; c: number; a1: string; text: string }[],
  gid: number,
  issues: IssueSink,
) {
  const byCell = new Map(family.people.map((w) => [`${w.cell.r}:${w.cell.c}`, w]));
  for (const a of annotations) {
    let owner: Work | undefined;
    for (let k = a.c - 1; k >= 1 && !owner; k--) {
      const pc = family.columns.blockContaining(k, a.r);
      if (pc) owner = byCell.get(`${pc.r}:${pc.c}`);
    }
    const text = sanitise(a.text);
    if (owner && text) owner.annotations.push(text);
    if (a.text.includes('$')) issues.add('NAME_MULTI', gid, a.a1, 'Several names are separated by $ in one cell.');
    issues.add('CELL_SIDE_NOTE', gid, a.a1, 'An uncoloured cell with text is shown as a side note.', {
      detail: owner ? { owner: owner.cell.a1 } : undefined,
    });
  }
}

function computePathKeys(families: FamilyWork[], issues: IssueSink) {
  const assignOrdinals = (siblings: Work[]) => {
    const seen = new Map<string, Work[]>();
    for (const s of [...siblings].sort((a, b) => a.cell.r - b.cell.r || a.cell.c - b.cell.c)) {
      const name = segmentName(s.name.primary);
      const group = seen.get(name) ?? [];
      s.segment = `${name}~${group.length}`;
      group.push(s);
      seen.set(name, group);
    }
    for (const group of seen.values())
      if (group.length > 1)
        for (const s of group)
          issues.add('DUP_SIBLING_NAME', s.gid, s.cell.a1, 'Siblings share a name; their ids depend on their order in the sheet.');
  };
  for (const f of families) {
    assignOrdinals(f.roots);
    for (const w of f.people) if (w.children.length) assignOrdinals(w.children);
    const visit = (w: Work, segments: { name: string; ordinal: number }[]) => {
      const [name, ordinal] = splitSegment(w.segment);
      const mine = [...segments, { name, ordinal }];
      w.pathKey = pathKey(f.sheet.gid, mine.map((s) => ({ name: s.name === '_' ? '' : s.name, ordinal: s.ordinal })));
      for (const c of w.children) visit(c, mine);
    };
    f.roots.forEach((r) => visit(r, []));
  }
}

function splitSegment(segment: string): [string, number] {
  const at = segment.lastIndexOf('~');
  return [segment.slice(0, at), Number(segment.slice(at + 1))];
}

function normaliseBirth(w: Work): string {
  if (!w.note.birth) return '';
  return sanitise(w.note.birth).toLowerCase().replace(/\s+/g, '');
}

function unionId(personId: string, order: number): string {
  return `u${personId.slice(1)}${order}`;
}

function buildUnions(all: Work[]): Map<string, Union> {
  const unions = new Map<string, Union>();
  for (const w of all) {
    for (const e of w.spouses) {
      const u: Union = { id: unionId(w.id, e.order), personId: w.id, order: e.order, partnerName: e.name };
      if (e.origin) u.partnerOrigin = e.origin;
      if (e.birthYear) u.partnerBirthYear = e.birthYear;
      if (e.comment) u.comment = e.comment;
      unions.set(u.id, u);
      w.unionIds.push(u.id);
    }
  }
  return unions;
}

interface Resolution {
  target: Work;
  resolvedBy: NonNullable<Union['resolvedBy']>;
  confidence: NonNullable<Union['confidence']>;
}

function namesSpouse(holder: Work, other: Work): boolean {
  const names = displayNameNames(other);
  return holder.spouses.some((e) => names.some((n) => nameAppearsIn(n, e.name)));
}

function validates(woman: Work, candidate: Work): boolean {
  return namesSpouse(candidate, woman) || namesSpouse(woman, candidate);
}

function findOwnUnion(holder: Work, other: Work, unions: Map<string, Union>): Union | undefined {
  const own = holder.unionIds.map((id) => unions.get(id)).filter((u): u is Union => !!u && u.personId === holder.id && !u.partnerId);
  const names = displayNameNames(other);
  return own.find((u) => names.some((n) => nameAppearsIn(n, u.partnerName)));
}

function connect(a: Work, b: Work, res: Omit<Resolution, 'target'>, unions: Map<string, Union>) {
  if (a === b) return;
  const already = a.unionIds.some((id) => unions.get(id)?.partnerId === b.id || (unions.get(id)?.personId === b.id && unions.get(id)?.partnerId === a.id));
  if (already) return;
  let ua = findOwnUnion(a, b, unions);
  let ub = findOwnUnion(b, a, unions);
  if (!ua && a.sex !== 'M') {
    const lone = a.unionIds.map((id) => unions.get(id)!).filter((u) => u.personId === a.id && !u.partnerId);
    if (lone.length === 1 && a.spouses.length === 1) ua = lone[0];
  }
  const aIsHolder = ua && (!ub || a.sex === 'M' || b.sex !== 'M');
  const keep = aIsHolder ? ua! : ub;
  const drop = aIsHolder ? ub : ua;
  const holder = aIsHolder ? a : b;
  const partner = aIsHolder ? b : a;
  let kept = keep;
  if (!kept) {
    const order = Math.max(0, ...holder.spouses.map((s) => s.order), ...holder.unionIds.map((id) => unions.get(id)?.order ?? 0)) + 1;
    kept = { id: unionId(holder.id, order), personId: holder.id, order, partnerName: partner.name.primary };
    unions.set(kept.id, kept);
    holder.unionIds.push(kept.id);
  }
  kept.partnerId = partner.id;
  kept.resolvedBy = res.resolvedBy;
  kept.confidence = res.confidence;
  if (drop) {
    unions.delete(drop.id);
    partner.unionIds = partner.unionIds.filter((id) => id !== drop.id);
  }
  if (!partner.unionIds.includes(kept.id)) partner.unionIds.push(kept.id);
}

function rescue(woman: Work, gidHint: number | undefined, byCell: Map<string, Work>, ranges: NamedRanges, all: Work[]): Resolution | undefined {
  for (const e of woman.spouses) {
    if (!e.rangeStyleName) continue;
    const range = ranges.find(e.rangeStyleName);
    const target = range && byCell.get(cellKey(range.gid, range.r1, range.c1));
    if (target && target !== woman && validates(woman, target)) return { target, resolvedBy: 'namedRangeText', confidence: 'medium' };
  }
  for (const e of woman.spouses) {
    const tokens = firstTwoNameTokens(e.rangeStyleName ?? e.name);
    if (!tokens) continue;
    const pool = all.filter((w) => w !== woman && w.sex !== 'F' && (gidHint === undefined || w.gid === gidHint));
    const hits = pool.filter((w) => {
      const own = k1Words(w.name.primary)[0];
      const father = w.parent ? k1Words(w.parent.name.primary)[0] : undefined;
      return own && father && sameWord(own, tokens[0]) && sameWord(father, tokens[1]) && namesSpouse(w, woman);
    });
    if (hits.length === 1) return { target: hits[0], resolvedBy: 'nameMatch', confidence: 'medium' };
  }
  return undefined;
}

function resolveLinks(all: Work[], byCell: Map<string, Work>, ranges: NamedRanges, unions: Map<string, Union>, issues: IssueSink) {
  for (const w of all) {
    const target = readLink(w.cell.cell.link, ranges);
    if (target.kind === 'none' || target.kind === 'external') continue;
    const at = w.cell.a1;
    let candidate: Work | undefined;
    let resolvedBy: Resolution['resolvedBy'] = 'namedRange';
    let gidHint: number | undefined;
    if (target.kind === 'namedRange') {
      if (target.asUrl) issues.add('LINK_AS_URL', w.gid, at, 'A named-range name was typed as a web address.', { personId: w.id, detail: { range: sanitise(target.range.name) } });
      candidate = byCell.get(cellKey(target.range.gid, target.range.r1, target.range.c1));
      gidHint = target.range.gid;
    } else if (target.kind === 'literal') {
      candidate = byCell.get(cellKey(target.gid, target.r, target.c));
      resolvedBy = 'literalRange';
      gidHint = target.gid;
    } else if (target.kind === 'unknownRange' && target.asUrl) {
      issues.add('LINK_AS_URL', w.gid, at, 'A named-range name was typed as a web address.', { personId: w.id });
    }
    if (candidate === w) candidate = undefined;

    if (candidate && validates(w, candidate)) {
      connect(w, candidate, { resolvedBy, confidence: 'high' }, unions);
      continue;
    }
    const rescued = rescue(w, gidHint, byCell, ranges, all);
    if (rescued) {
      connect(w, rescued.target, rescued, unions);
      issues.add('LINK_RESCUED', w.gid, at, 'The link did not lead to a spouse; the spouse was found by name.', {
        personId: w.id,
        detail: { chosen: `${rescued.target.cell.a1}`, chosenGid: String(rescued.target.gid), by: rescued.resolvedBy },
      });
      continue;
    }
    if (candidate && target.kind === 'namedRange') {
      connect(w, candidate, { resolvedBy, confidence: 'low' }, unions);
      issues.add('LINK_UNVALIDATED', w.gid, at, 'The link target does not name this person as a spouse.', { personId: w.id });
      continue;
    }
    issues.add('LINK_STALE', w.gid, at, 'The link points to rows that no longer start at a person; re-link to a named range.', { personId: w.id });
  }
}

function resolveRangeStyleSpouses(all: Work[], byCell: Map<string, Work>, ranges: NamedRanges, unions: Map<string, Union>) {
  for (const w of all) {
    for (const e of w.spouses) {
      if (!e.rangeStyleName) continue;
      const u = unions.get(unionId(w.id, e.order));
      if (!u || u.partnerId) continue;
      const range = ranges.find(e.rangeStyleName);
      const target = range && byCell.get(cellKey(range.gid, range.r1, range.c1));
      if (!target || target === w) continue;
      connect(w, target, { resolvedBy: 'namedRangeText', confidence: validates(w, target) ? 'medium' : 'low' }, unions);
    }
  }
}

function attributeAllMothers(all: Work[], issues: IssueSink) {
  const byId = new Map(all.map((w) => [w.id, w]));
  for (const w of all) {
    const { attributions, inferred } = attributeMothers({ parentId: w.id, childIds: w.children.map((c) => c.id), unionIds: w.unionIds });
    for (const a of attributions) {
      const child = byId.get(a.childId)!;
      child.parentUnionId = a.unionId;
      if (a.inferred) child.parentUnionInferred = true;
    }
    if (inferred) issues.add('MOTHER_INFERRED', w.gid, w.cell.a1, 'Children are attributed to the first spouse.', { personId: w.id });
  }
}

function readNamesAr(sheet: SheetGrid | undefined, issues: IssueSink): NamesAr | undefined {
  if (!sheet) return undefined;
  const names = buildNamesAr(readNamesArRows(sheet));
  for (const p of names.problems) issues.add(p.code, sheet.gid, `A${p.row}`, p.code === 'NAMES_AR_DUPLICATE' ? 'Two rows of Names_AR have the same key.' : 'A Names_AR row has an unknown status.', { detail: { key: p.key, info: p.detail } });
  return names;
}

function readBranches(sheet: SheetGrid | undefined, ranges: NamedRanges, byCell: Map<string, Work>, issues: IssueSink): Branch[] {
  if (!sheet) return [];
  return readLinksTab(sheet).branches.map((b) => {
    const target = readLink(b.link, ranges);
    let person: Work | undefined;
    if (target.kind === 'namedRange') person = byCell.get(cellKey(target.range.gid, target.range.r1, target.range.c1));
    else if (target.kind === 'literal') person = byCell.get(cellKey(target.gid, target.r, target.c));
    if (!b.link) issues.add('BRANCH_UNLINKED', sheet.gid, b.a1, 'A row of the Links tab has no link.');
    const branch: Branch = { labelEn: b.labelEn, linked: !!person };
    if (b.labelAr) branch.labelAr = b.labelAr;
    if (person) branch.personId = person.id;
    return branch;
  });
}

function preorder(roots: Work[]): Work[] {
  const out: Work[] = [];
  const visit = (w: Work) => {
    out.push(w);
    for (const c of w.children) visit(c);
  };
  roots.forEach(visit);
  return out;
}

function toPerson(w: Work, families: FamilyWork[], namesAr: NamesAr | undefined): Person {
  const ordered = orderSiblings(w.children.map((c) => ({ sheetOrder: c.cell.r, year: c.birth?.year, w: c })));
  const name: Person['name'] = {
    primary: w.name.unnamed ? '' : w.name.primary,
    alternates: w.name.alternates,
    folded: k1Words(w.name.primary).join(' '),
  };
  const ar = w.name.unnamed || w.name.unknown ? undefined : arabicFor(namesAr, w.name.primary);
  if (ar) {
    name.ar = ar.text;
    name.arStatus = ar.status;
  }
  const p: Person = {
    id: w.id,
    key: w.key,
    familyId: `f${families[w.familyIndex].sheet.gid}`,
    name,
    sex: w.sex,
    childIds: ordered.map((o) => o.w.id),
    generation: w.generation,
    unionIds: w.unionIds,
  };
  if (w.role) p.role = w.role;
  if (w.parent) p.parentId = w.parent.id;
  if (w.parentUnionId) p.parentUnionId = w.parentUnionId;
  if (w.parentUnionInferred) p.parentUnionInferred = true;
  if (w.name.unnamed) p.unnamed = true;
  if (w.birth) p.birth = w.birth;
  if (w.death) p.death = w.death;
  if (w.deceased) p.deceased = true;
  if (w.emigration) p.emigration = w.emigration;
  if (w.note.lines.length) p.noteLines = w.note.lines as NoteLine[];
  if (w.annotations.length) p.annotations = w.annotations;
  if (w.anchors.length) p.anchors = w.anchors;
  p.cell = { gid: w.gid, a1: w.cell.a1, row: w.cell.r, col: w.cell.c, rowEnd: w.cell.rowEnd };
  if (w.colour) p.colour = w.colour;
  return p;
}
