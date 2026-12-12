import { readFileSync, existsSync } from 'node:fs';
import type { GridSnapshot } from '../src/shared/grid';
import { parseWorkbook } from '../src/shared/parse';
import { buildCheckReport, reportIssueTotal } from '../src/server/checkReport';
import type { NamesArRow } from '../src/shared/names/namesAr';

const realPath = 'test/fixtures/real/snapshot.json';
const pseudoPath = 'test/fixtures/pseudo/snapshot.json';
const path = existsSync(realPath) ? realPath : pseudoPath;

describe.skipIf(!existsSync(path))('data-check report', () => {
  const { model } = parseWorkbook(JSON.parse(readFileSync(path, 'utf8')) as GridSnapshot);
  const issues = model.issues ?? [];

  it('lists every parser issue exactly once', () => {
    const report = buildCheckReport({ model });
    expect(reportIssueTotal(report)).toBe(issues.length);
    const bySeverity = { error: 0, warning: 0, info: 0 };
    for (const i of issues) bySeverity[i.severity]++;
    expect(report.summary.issues).toEqual(bySeverity);
    expect(report.summary.people).toBe(model.people.length);
  });

  it('groups non-legend colours by colour with their cells', () => {
    const report = buildCheckReport({ model });
    const expected = issues.filter((i) => i.code === 'COLOUR_NOT_IN_LEGEND');
    expect(report.colours.reduce((n, c) => n + c.count, 0)).toBe(expected.length);
    expect(new Set(report.colours.map((c) => c.colour)).size).toBe(report.colours.length);
    expect(report.colours.every((c) => c.rows.every((r) => r.detail?.colour === c.colour))).toBe(true);
  });

  it('names the person on rows that belong to a person cell', () => {
    const report = buildCheckReport({ model });
    const rows = report.tabs.flatMap((t) => t.groups.flatMap((g) => g.rows));
    const stale = rows.filter((r) => r.code === 'LINK_STALE');
    expect(stale.every((r) => r.personId && r.name !== undefined)).toBe(true);
  });

  it('has a Names_AR section with missing spellings when the tab exists', () => {
    const row = (n: number, latin: string, arabic: string, status: string): NamesArRow => ({ row: n, latin, arabic, status, kind: '', count: '', source: '', same_as: '', comment: '' });
    const firstGiven = model.people.find((p) => p.name.primary && !p.unnamed)!.name.primary.split(/\s+/)[0];
    const report = buildCheckReport({ model, namesArRows: [row(2, firstGiven, 'س', 'ok'), row(3, 'Zzqx', '', 'draft')] });
    expect(report.namesAr.present).toBe(true);
    expect(report.namesAr.byStatus.ok).toBe(1);
    expect(report.namesAr.byStatus.missing).toBe(1);
    expect(report.namesAr.missing.length).toBeGreaterThan(10);
    expect(report.namesAr.missing.some((m) => m.latin.toLowerCase() === firstGiven.toLowerCase())).toBe(false);
    expect(buildCheckReport({ model }).namesAr.present).toBe(false);
  });
});
