import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Model } from '../src/shared/model';
import { indexModel } from '../src/client/state/modelIndex';
import { computeStats, diaspora, givenName } from '../src/client/state/stats';
import { passesTree, treeFilterCount } from '../src/client/search/filter';
import { nearbyNames } from '../src/client/search/nearby';
import { pathBetween, stepBetween } from '../src/client/tree/focus';
import { allBelow, branchSvg } from '../src/client/tree/printSvg';
import { buildVisible } from '../src/client/tree/visible';
import { layout } from '../src/client/tree/layout';
import { defaultExpanded, isFamilyId, rootsFor, VILLAGE } from '../src/client/state/store';
import { fromFragment, toFragment } from '../src/client/state/url';
import { classifyLoadError } from '../src/client/data/errors';
import { describePath } from '../src/client/state/people';
import { fitInto } from '../src/client/tree/overview';
import { lodFor, BLOCK_K } from '../src/client/tree/render';
import { setLang } from '../src/client/i18n';

const demo = JSON.parse(readFileSync(resolve(__dirname, 'fixtures/synthetic/demo-model.json'), 'utf8')) as Model;
const pseudoPath = resolve(__dirname, 'fixtures/pseudo/model.json');
const pseudo = existsSync(pseudoPath) ? (JSON.parse(readFileSync(pseudoPath, 'utf8')) as Model) : null;
const models: [string, Model][] = [['demo', demo], ...(pseudo ? ([['pseudo', pseudo]] as [string, Model][]) : [])];

describe.each(models)('statistics on %s', (_, model) => {
  const s = computeStats(model);
  it('per-family, per-generation and per-sex counts add up to the total', () => {
    expect(s.perFamily.reduce((n, r) => n + r.count, 0)).toBe(model.people.length);
    expect(s.perGeneration.reduce((n, r) => n + r.count, 0)).toBe(model.people.length);
    expect(s.perSex.M + s.perSex.F + s.perSex.U).toBe(model.people.length);
    for (const f of model.families) expect(s.perFamily.find((r) => r.familyId === f.id)?.count).toBe(f.personCount);
  });
  it('births per decade add up to people with a known birth year', () => {
    expect(s.birthsPerDecade.reduce((n, r) => n + r.count, 0)).toBe(s.knownBirthYear);
    expect(s.knownBirthYear).toBe(model.people.filter((p) => p.birth?.year !== undefined).length);
  });
  it('each resolved marriage is counted once', () => {
    const pairs = new Set(model.unions.filter((u) => u.partnerId).map((u) => [u.personId, u.partnerId].sort().join('|')));
    expect(s.marriages.reduce((n, m) => n + m.count, 0)).toBe(pairs.size);
  });
  it('the generation grid holds every person once', () => {
    let n = 0;
    for (const row of s.generationGrid.values()) for (const ids of row.values()) n += ids.length;
    expect(n).toBe(model.people.length);
  });
  it('frequent names are sorted and never unnamed', () => {
    for (let i = 1; i < s.commonNames.length; i++) expect(s.commonNames[i - 1].count).toBeGreaterThanOrEqual(s.commonNames[i].count);
    expect(s.commonNames.every((r) => !/^\?/.test(r.name))).toBe(true);
  });
  it('diaspora covers every emigration entry', () => {
    const d = diaspora(model);
    const n = d.countries.reduce((a, c) => a + c.people.length, 0) + d.unmapped.reduce((a, c) => a + c.people.length, 0);
    expect(n).toBe(model.people.filter((p) => p.emigration).length);
    expect(d.total).toBe(n);
    expect(d.unmapped.every((u) => u.people.every((p) => !p.emigration?.country))).toBe(true);
  });
});

describe('given name', () => {
  it('takes the first word and skips unknowns', () => {
    const p = (primary: string, unnamed = false) => ({ name: { primary, alternates: [], folded: '' }, unnamed }) as never;
    expect(givenName(p('youssef hanna'))).toBe('Youssef');
    expect(givenName(p('??'))).toBeNull();
    expect(givenName(p('Adam', true))).toBeNull();
  });
});

describe('tree filters', () => {
  const p = demo.people.find((x) => x.birth?.year !== undefined)!;
  it('year range and role', () => {
    expect(passesTree(p, { from: p.birth!.year, to: p.birth!.year })).toBe(true);
    expect(passesTree(p, { from: p.birth!.year! + 1 })).toBe(false);
    expect(passesTree(p, { role: p.role ? 'none' : 'priest' })).toBe(false);
    expect(treeFilterCount({ sex: 'M', from: 1900 })).toBe(2);
    expect(treeFilterCount({})).toBe(0);
  });
});

describe('nearby names', () => {
  it('offers close names for a misspelling, at most three', () => {
    const name = demo.people.find((x) => !x.unnamed && (x.name.primary ?? '').length >= 5)!.name.primary.split(/\s+/)[0];
    const typo = name.slice(0, -1) + (name.endsWith('x') ? 'y' : 'x');
    const out = nearbyNames(demo, typo);
    expect(out.length).toBeGreaterThan(0);
    expect(out.length).toBeLessThanOrEqual(3);
    expect(out.map((x) => x.toLowerCase())).toContain(name.toLowerCase());
  });
  it('returns nothing for numbers only', () => {
    expect(nearbyNames(demo, '1890')).toEqual([]);
  });
});

describe('path through a marriage', () => {
  const index = indexModel(demo);
  const cross = demo.unions.find((u) => u.partnerId && index.byId.get(u.partnerId)!.familyId !== index.byId.get(u.personId)!.familyId);
  it.skipIf(!cross)('crosses families through a resolved marriage', () => {
    const a = index.byId.get(cross!.personId)!;
    const b = index.byId.get(cross!.partnerId!)!;
    const from = a.childIds[0] ?? a.id;
    const to = b.parentId ?? b.id;
    const chain = pathBetween(index, from, to)!;
    expect(chain[0]).toBe(from);
    expect(chain[chain.length - 1]).toBe(to);
    const steps = chain.slice(1).map((id, i) => stepBetween(index, chain[i], id));
    expect(steps).toContain('spouse');
    setLang('en');
    const text = describePath(index, chain, 'latin');
    expect(text.split(', ').length).toBe(chain.length);
    expect(text).toMatch(/husband of|wife of|married to/);
  });
});

describe('whole village', () => {
  const index = indexModel(demo);
  it('roots are all families in order', () => {
    expect(rootsFor(index, VILLAGE)).toEqual(demo.families.flatMap((f) => f.rootIds));
    expect(isFamilyId(index, VILLAGE)).toBe(true);
    expect(isFamilyId(index, 'nope')).toBe(false);
  });
  it('default expansion covers every family', () => {
    const e = defaultExpanded(index, VILLAGE);
    const fams = new Set([...e].map((id) => index.byId.get(id)!.familyId));
    expect(fams.size).toBe(demo.families.filter((f) => f.personCount > 1).length);
  });
  it('family blocks are separated by a larger gap', () => {
    const roots = rootsFor(index, VILLAGE);
    const starts = new Set<number>();
    let at = 0;
    for (const f of demo.families) {
      if (at) starts.add(at);
      at += f.rootIds.length;
    }
    const root = buildVisible(index, roots, new Set());
    const size = () => ({ w: 100, h: 20 });
    const L = layout(root, { orientation: 'h', rtl: false, skipRoot: true, size, gapBefore: (i) => (starts.has(i) ? 140 : 32) });
    const ys = roots.map((id) => L.byId.get(id)!.y);
    for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBe(20 + (starts.has(i) ? 140 : 32));
  });
  it('block level only in the village and only when zoomed far out', () => {
    expect(lodFor(BLOCK_K / 2, true)).toBe('block');
    expect(lodFor(BLOCK_K / 2, false)).toBe('far');
    expect(lodFor(1, true)).toBe('near');
  });
});

describe('print layout', () => {
  const index = indexModel(demo);
  it('draws the whole branch below a person, with a title', () => {
    const head = demo.people.find((p) => (index.descendants.get(p.id) ?? 0) > 3)!;
    setLang('en');
    const { svg, entries } = branchSvg(index, { rootIds: [head.id], mode: 'latin', rtl: false, title: 'Branch', dateLine: 'Printed on 12 December 2026', paper: 'A4' });
    expect(entries).toBe((index.descendants.get(head.id) ?? 0) + 1);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('width="297mm"');
    expect(svg).toContain('Printed on 12 December 2026');
    expect(allBelow(index, [head.id]).has(head.id)).toBe(true);
  });
  it('escapes names', () => {
    const m: Model = JSON.parse(JSON.stringify(demo));
    m.people[0].name.primary = '<b>&';
    const { svg } = branchSvg(indexModel(m), { rootIds: [m.people[0].id], mode: 'latin', rtl: true, title: 't', dateLine: 'd', paper: 'A3' });
    expect(svg).toContain('&lt;b&gt;&amp;');
    expect(svg).not.toContain('<b>');
  });
});

describe('overview fit', () => {
  it('keeps the whole layout inside the map', () => {
    const f = fitInto({ x0: -500, y0: 0, x1: 500, y1: 4000 }, 200, 140);
    expect(f.ox + f.scale * -500).toBeGreaterThanOrEqual(0);
    expect(f.ox + f.scale * 500).toBeLessThanOrEqual(200);
    expect(f.oy + f.scale * 4000).toBeLessThanOrEqual(140);
  });
});

describe('links and errors', () => {
  it('browse tab round-trips through the link', () => {
    const frag = toFragment({ v: 'browse', b: 'stats', f: VILLAGE });
    expect(fromFragment(frag)).toMatchObject({ v: 'browse', b: 'stats', f: VILLAGE });
    expect(toFragment({ v: 'tree', b: 'stats' })).toBe('');
    expect(fromFragment('b=evil').b).toBeUndefined();
  });
  it('classifies load errors', () => {
    expect(classifyLoadError(new Error('Service invoked too many times for one day: urlfetch.'))).toBe('quota');
    expect(classifyLoadError(new Error('Exceeded maximum execution time'))).toBe('quota');
    expect(classifyLoadError(new Error('HTTP 404'))).toBe('unreachable');
    expect(classifyLoadError(undefined)).toBe('unreachable');
  });
});
