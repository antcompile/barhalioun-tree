import type { Issue, Model, Person, Severity } from '../shared/model';
import type { NamesArRow, UsableStatus } from '../shared/names/namesAr';
import { buildNamesAr } from '../shared/names/namesAr';
import { collectSpellings } from '../shared/names/collect';

export interface CheckRow {
  code: string;
  severity: Severity;
  gid: number;
  a1: string;
  personId?: string;
  name?: string;
  message: string;
  detail?: Record<string, string>;
}

export interface CheckReport {
  sourceStamp: string;
  generatedAt: string;
  summary: {
    people: number;
    families: number;
    unionsLinked: number;
    unionsTextOnly: number;
    linksStale: number;
    issues: Record<Severity, number>;
    byCode: Record<string, number>;
  };
  tabs: { gid: number; title: string; groups: { severity: Severity; rows: CheckRow[] }[] }[];
  colours: { colour: string; count: number; rows: CheckRow[] }[];
  sideNotes: CheckRow[];
  namesAr: {
    present: boolean;
    byStatus: Record<UsableStatus, number>;
    missing: { latin: string; count: number }[];
    duplicates: CheckRow[];
    odd: CheckRow[];
  };
}

const SEVERITY_ORDER: Severity[] = ['error', 'warning', 'info'];
const SECTION_CODES = new Set(['COLOUR_NOT_IN_LEGEND', 'CELL_SIDE_NOTE', 'NAMES_AR_DUPLICATE', 'NAMES_AR_STATUS']);

function personByCell(model: Model): Map<string, Person> {
  const map = new Map<string, Person>();
  for (const p of model.people) if (p.cell) map.set(`${p.cell.gid}:${p.cell.a1}`, p);
  return map;
}

function displayName(p: Person | undefined): string | undefined {
  if (!p) return undefined;
  if (p.unnamed) return '(unnamed)';
  return p.name.primary === '?' || p.name.primary === '??' ? '(unknown)' : p.name.primary;
}

export interface CheckReportInput {
  model: Model;
  namesArRows?: NamesArRow[];
}

export function buildCheckReport({ model, namesArRows }: CheckReportInput): CheckReport {
  const issues: Issue[] = model.issues ?? [];
  const byCell = personByCell(model);
  const byId = new Map(model.people.map((p) => [p.id, p]));
  const toRow = (i: Issue): CheckRow => {
    const person = (i.personId && byId.get(i.personId)) || byCell.get(`${i.gid}:${i.a1}`) || (i.detail?.owner ? byCell.get(`${i.gid}:${i.detail.owner}`) : undefined);
    const row: CheckRow = { code: i.code, severity: i.severity, gid: i.gid, a1: i.a1, message: i.message };
    if (person) {
      row.personId = person.id;
      row.name = displayName(person);
    }
    if (i.detail) row.detail = { ...i.detail };
    return row;
  };

  const titleOf = new Map<number, string>();
  for (const f of model.families) titleOf.set(Number(f.id.slice(1)), f.title);
  for (const t of model.ignoredTabs ?? []) if (!titleOf.has(t.gid)) titleOf.set(t.gid, t.title);

  const severityCount: Record<Severity, number> = { error: 0, warning: 0, info: 0 };
  const byCode: Record<string, number> = {};
  for (const i of issues) {
    severityCount[i.severity]++;
    byCode[i.code] = (byCode[i.code] ?? 0) + 1;
  }

  const tabMap = new Map<number, Map<Severity, CheckRow[]>>();
  for (const i of issues) {
    if (SECTION_CODES.has(i.code)) continue;
    const groups = tabMap.get(i.gid) ?? new Map<Severity, CheckRow[]>();
    tabMap.set(i.gid, groups);
    const rows = groups.get(i.severity) ?? [];
    groups.set(i.severity, rows);
    rows.push(toRow(i));
  }
  const tabOrder = (gid: number) => {
    const idx = model.families.findIndex((f) => f.id === `f${gid}`);
    return idx < 0 ? Number.MAX_SAFE_INTEGER : idx;
  };
  const tabs = [...tabMap.entries()]
    .sort(([a], [b]) => tabOrder(a) - tabOrder(b) || a - b)
    .map(([gid, groups]) => ({
      gid,
      title: titleOf.get(gid) ?? String(gid),
      groups: SEVERITY_ORDER.filter((s) => groups.has(s)).map((severity) => ({ severity, rows: groups.get(severity)! })),
    }));

  const colourMap = new Map<string, CheckRow[]>();
  for (const i of issues.filter((x) => x.code === 'COLOUR_NOT_IN_LEGEND')) {
    const colour = i.detail?.colour ?? 'unknown';
    const rows = colourMap.get(colour) ?? [];
    colourMap.set(colour, rows);
    rows.push(toRow(i));
  }
  const colours = [...colourMap.entries()]
    .map(([colour, rows]) => ({ colour, count: rows.length, rows }))
    .sort((a, b) => b.count - a.count || a.colour.localeCompare(b.colour));

  const byStatus: Record<UsableStatus, number> = { ok: 0, draft: 0, skip: 0, missing: 0 };
  const missing: { latin: string; count: number }[] = [];
  if (namesArRows) {
    const names = buildNamesAr(namesArRows);
    for (const e of names.entries.values()) byStatus[e.status]++;
    for (const s of collectSpellings(model)) {
      const entry = names.entries.get(s.key);
      if (!entry || entry.status === 'missing') missing.push({ latin: s.latin, count: s.count });
    }
    missing.sort((a, b) => b.count - a.count || a.latin.localeCompare(b.latin));
  }

  return {
    sourceStamp: model.sourceStamp,
    generatedAt: model.generatedAt,
    summary: {
      people: model.people.length,
      families: model.families.length,
      unionsLinked: model.unions.filter((u) => u.partnerId).length,
      unionsTextOnly: model.unions.filter((u) => !u.partnerId).length,
      linksStale: byCode.LINK_STALE ?? 0,
      issues: severityCount,
      byCode,
    },
    tabs,
    colours,
    sideNotes: issues.filter((i) => i.code === 'CELL_SIDE_NOTE').map(toRow),
    namesAr: {
      present: !!namesArRows,
      byStatus,
      missing,
      duplicates: issues.filter((i) => i.code === 'NAMES_AR_DUPLICATE').map(toRow),
      odd: issues.filter((i) => i.code === 'NAMES_AR_STATUS').map(toRow),
    },
  };
}

export function reportIssueTotal(report: CheckReport): number {
  const inTabs = report.tabs.reduce((n, t) => n + t.groups.reduce((m, g) => m + g.rows.length, 0), 0);
  const inColours = report.colours.reduce((n, c) => n + c.count, 0);
  return inTabs + inColours + report.sideNotes.length + report.namesAr.duplicates.length + report.namesAr.odd.length;
}
