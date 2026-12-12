import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Model } from '../src/shared/model';
import { dictionaries } from '../src/shared/i18n';
import { sanitise } from '../src/shared/text/sanitise';
import { buildIndex, search } from '../src/shared/search/index';
import { indexModel, type ModelIndex } from '../src/client/state/modelIndex';
import { ancestorSet, descendantSet, focusSet, pathBetween, stepBetween } from '../src/client/tree/focus';
import { toRecords } from '../src/client/search/records';
import { applyFilters, facets, passes } from '../src/client/search/filter';
import { decodeFilters, encodeFilters, fromFragment, toFragment } from '../src/client/state/url';
import { alphabetical, byCountry, byDecade, byGeneration, lineageLine, personDetails, rowData } from '../src/client/state/people';
import { entryBox, nameLines } from '../src/client/tree/metrics';
import { buildVisible } from '../src/client/tree/visible';
import { layout } from '../src/client/tree/layout';
import { setLang } from '../src/client/i18n';

const demo = JSON.parse(readFileSync(resolve(__dirname, 'fixtures/synthetic/demo-model.json'), 'utf8')) as Model;
const pseudoPath = resolve(__dirname, 'fixtures/pseudo/model.json');
const pseudo = existsSync(pseudoPath) ? (JSON.parse(readFileSync(pseudoPath, 'utf8')) as Model) : null;

function namesCopy(m: Model): Model {
  return {
    ...m,
    fieldSet: 'names',
    people: m.people.map((p) => ({
      id: p.id,
      key: p.key,
      familyId: p.familyId,
      name: p.name,
      sex: p.sex,
      role: p.role,
      parentId: p.parentId,
      childIds: p.childIds,
      generation: p.generation,
      unionIds: p.unionIds,
      unnamed: p.unnamed,
    })),
    unions: m.unions.map((u) => ({ id: u.id, personId: u.personId, order: u.order, partnerName: u.partnerName, partnerId: u.partnerId })),
  };
}

const models: [string, Model][] = [['demo', demo], ['demo names copy', namesCopy(demo)]];
if (pseudo) models.push(['pseudo', pseudo], ['pseudo names copy', namesCopy(pseudo)]);

function bruteAncestors(m: Model, id: string): Set<string> {
  const out = new Set<string>();
  let changed = true;
  out.add(id);
  while (changed) {
    changed = false;
    for (const p of m.people) {
      if (out.has(p.id) || !p.childIds.some((c) => out.has(c))) continue;
      out.add(p.id);
      changed = true;
    }
  }
  out.delete(id);
  return out;
}

function bruteDescendants(m: Model, id: string): Set<string> {
  const out = new Set<string>();
  for (const p of m.people) if (p.id !== id && bruteAncestors(m, p.id).has(id)) out.add(p.id);
  return out;
}

function brutePath(m: Model, a: string, b: string): string[] | null {
  const nbr = new Map<string, string[]>();
  const add = (x: string, y: string) => nbr.set(x, [...(nbr.get(x) ?? []), y]);
  for (const p of m.people) if (p.parentId) {
    add(p.id, p.parentId);
    add(p.parentId, p.id);
  }
  const prev = new Map<string, string | null>([[a, null]]);
  const queue = [a];
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur === b) break;
    for (const n of nbr.get(cur) ?? []) if (!prev.has(n)) {
      prev.set(n, cur);
      queue.push(n);
    }
  }
  if (!prev.has(b)) return null;
  const out: string[] = [];
  for (let cur: string | null = b; cur; cur = prev.get(cur) ?? null) out.unshift(cur);
  return out;
}

const sample = <T>(xs: T[], n: number, seed = 7): T[] => {
  const out: T[] = [];
  let s = seed;
  for (let i = 0; i < n; i++) {
    s = (s * 1103515245 + 12345) % 2147483648;
    out.push(xs[s % xs.length]);
  }
  return out;
};

const eq = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((x) => b.has(x));

describe('focus sets match a brute-force computation', () => {
  const index = indexModel(demo);
  it('ancestors, descendants and both', () => {
    for (const p of sample(demo.people, 15)) {
      expect(eq(ancestorSet(index, p.id), bruteAncestors(demo, p.id))).toBe(true);
      expect(eq(descendantSet(index, p.id), bruteDescendants(demo, p.id))).toBe(true);
      const both = new Set([...bruteAncestors(demo, p.id), ...bruteDescendants(demo, p.id), p.id]);
      expect(eq(focusSet(index, p.id), both)).toBe(true);
    }
  });
  it('path between two people', () => {
    const a = sample(demo.people, 60, 11);
    const b = sample(demo.people, 60, 29);
    let found = 0;
    for (let i = 0; i < a.length; i++) {
      const got = pathBetween(index, a[i].id, b[i].id);
      const want = brutePath(demo, a[i].id, b[i].id);
      if (want) {
        expect(got).toEqual(want);
        found++;
      } else if (got) {
        const steps = got.slice(1).map((id, j) => stepBetween(index, got[j], id));
        expect(steps).toContain('spouse');
      }
    }
    expect(found).toBeGreaterThan(10);
  });
});

describe('dictionaries', () => {
  const keys = (d: object) => Object.keys(d).sort();
  it('en and ar have the same keys and kinds', () => {
    expect(keys(dictionaries.ar)).toEqual(keys(dictionaries.en));
    for (const k of keys(dictionaries.en)) {
      expect(typeof (dictionaries.ar as Record<string, unknown>)[k]).toBe(typeof (dictionaries.en as Record<string, unknown>)[k]);
    }
  });

  const samples = (d: Record<string, unknown>): string[] => {
    const out: string[] = [];
    for (const v of Object.values(d)) {
      if (typeof v === 'string') out.push(v);
      else if (Array.isArray(v)) out.push(...v);
      else if (typeof v === 'function') {
        for (const args of [[1], [37], ['Name'], ['M', 'Name'], ['F', 'Name'], ['U', 'Name'], [3, 37], ['Name', 'Other'], [1890]]) {
          const r = (v as (...a: unknown[]) => unknown)(...args);
          if (typeof r === 'string') out.push(r);
        }
      }
    }
    return out;
  };

  for (const lang of ['en', 'ar'] as const) {
    it(`${lang}: sanitise leaves every string unchanged and copy rules hold`, () => {
      for (const s of samples(dictionaries[lang] as unknown as Record<string, unknown>)) {
        expect(sanitise(s)).toBe(s);
        expect(s).not.toMatch(/[–—‘’“”…]/);
        expect(s).not.toMatch(/[٠-٩۰-۹]/);
        expect(s).not.toMatch(/\p{Extended_Pictographic}/u);
      }
    });
  }

  it('en strings are sentence case', () => {
    for (const s of samples(dictionaries.en as unknown as Record<string, unknown>)) {
      const words = s.split(/(?<=[.:?!])\s+/).flatMap((sentence) => sentence.split(/\s+/).slice(1)).filter((w) => /^[A-Z][a-z]/.test(w));
      const allowed = ['Name', 'Other', 'Arabic', 'English', 'Latin'];
      expect(words.filter((w) => !allowed.some((a) => w.startsWith(a)))).toEqual([]);
    }
  });
});

describe('url fragment', () => {
  it('round-trips every field', () => {
    const u = { p: 'p0001', v: 'list' as const, f: 'f1001', lang: 'ar' as const, o: 'v' as const, q: 'كاري 1890', qf: { family: 'f1001', generation: 3, sex: 'F' as const, deceased: 'no' as const, country: 'Australia' }, qi: 2 };
    expect(fromFragment('#' + toFragment(u))).toEqual(u);
  });
  it('ignores junk', () => {
    expect(fromFragment('#v=nope&lang=fr&o=x&qi=0&qf=gen:a;sex:Q')).toEqual({ qf: {} });
    expect(decodeFilters(encodeFilters({}))).toEqual({});
  });
});

for (const [label, model] of models) {
  describe(`client derivations on ${label}`, () => {
    const index: ModelIndex = indexModel(model);
    for (const lang of ['en', 'ar'] as const) {
      it(`${lang}: records, search, filters, browse, panel and layout do not throw`, () => {
        setLang(lang);
        const records = toRecords(model);
        expect(records).toHaveLength(model.people.length);
        for (let i = 1; i < records.length; i++) {
          const a = records[i - 1].order;
          const b = records[i].order;
          expect(a.family < b.family || (a.family === b.family && (a.generation < b.generation || (a.generation === b.generation && a.sheet <= b.sheet)))).toBe(true);
        }
        const si = buildIndex(records);
        const someone = model.people.find((p) => p.name.primary && !p.unnamed)!;
        const res = search(si, someone.name.primary, { limit: records.length });
        expect(res.results.some((r) => r.key === someone.id)).toBe(true);
        const ids = res.results.map((r) => r.key);
        const f = facets(ids, index, {});
        const famCount = [...f.family.values()].reduce((x, y) => x + y, 0);
        expect(famCount).toBe(ids.length);
        const filtered = applyFilters(ids, index, { family: someone.familyId });
        expect(filtered.every((id) => index.byId.get(id)!.familyId === someone.familyId)).toBe(true);
        expect(filtered.length).toBe(f.family.get(someone.familyId));

        for (const fam of model.families) {
          const groups = alphabetical(index, fam.id, 'latin', lang);
          expect(groups.reduce((n, g) => n + g.people.length, 0)).toBe(model.people.filter((p) => p.familyId === fam.id).length);
          byGeneration(index, fam.id);
        }
        byCountry(index);
        expect(byDecade(index).reduce((n, g) => n + g.people.length, 0)).toBe(model.people.length);

        for (const p of model.people) {
          const d = personDetails(index, p.id)!;
          expect(d.name.length).toBeGreaterThan(0);
          lineageLine(index, p, 'both');
          rowData(index, p, 'arabic', lang);
          for (const mode of ['latin', 'arabic', 'both'] as const) {
            nameLines(p, mode, lang === 'ar');
            entryBox(p, index, p.childIds.length > 0, 0, mode, lang === 'ar');
          }
        }
        const fam = model.families[0];
        const root = buildVisible(index, fam.rootIds, new Set(model.people.filter((p) => p.familyId === fam.id).map((p) => p.id)));
        const L = layout(root, { orientation: 'h', rtl: lang === 'ar', skipRoot: true, size: (n) => entryBox(n.data.person!, index, n.data.hasChildren, n.data.hidden, 'both', lang === 'ar') });
        expect(L.nodes.length).toBe(model.people.filter((p) => p.familyId === fam.id).length);
      });
    }

    if (label.includes('names')) {
      it('a names copy has no details to show', () => {
        const p = model.people.find((x) => x.childIds.length)!;
        const d = personDetails(index, p.id)!;
        expect(d.birth).toBeUndefined();
        expect(d.notes).toEqual([]);
        expect(d.nothingRecorded).toBe(true);
        expect(passes(p, { deceased: 'no' })).toBe(true);
      });
    }
  });
}

describe('names in display modes', () => {
  const p = demo.people.find((x) => x.name.ar)!;
  it('uses Arabic only when a spelling exists', () => {
    expect(nameLines(p, 'arabic', false).main).toBe(p.name.ar);
    expect(nameLines(p, 'both', false)).toMatchObject({ main: p.name.primary, alt: p.name.ar });
    expect(nameLines(p, 'both', true)).toMatchObject({ main: p.name.ar, alt: p.name.primary });
    const latinOnly = { ...p, name: { ...p.name, ar: undefined } };
    expect(nameLines(latinOnly, 'arabic', true)).toEqual({ main: p.name.primary, mainAr: false });
  });
});

describe('web app location bridge', () => {
  it('reads parameters, writes with history.replace and push, and links from the exec URL', async () => {
    const calls: [string, Record<string, string>][] = [];
    const g = globalThis as Record<string, unknown>;
    g.google = {
      script: {
        url: { getLocation: (cb: (l: object) => void) => cb({ parameter: { p: 'p1', lang: 'ar' }, hash: 'q=kari' }) },
        history: {
          replace: (_s: unknown, params: Record<string, string>) => calls.push(['replace', params]),
          push: (_s: unknown, params: Record<string, string>) => calls.push(['push', params]),
          setChangeHandler: () => undefined,
        },
      },
    };
    g.window = { __VIZ_BOOT__: { execUrl: 'https://script.google.com/macros/s/ID/exec', siteBaseUrl: null } };
    try {
      const { locationBridge } = await import('../src/client/state/url');
      const b = locationBridge();
      expect(b.kind).toBe('webapp');
      expect(fromFragment(await b.read())).toEqual({ p: 'p1', lang: 'ar', q: 'kari' });
      b.write('p=p2&f=f1', false);
      b.write('p=p2&f=f1', true);
      b.write('p=p3', true);
      expect(calls).toEqual([
        ['replace', { p: 'p2', f: 'f1' }],
        ['push', { p: 'p3' }],
      ]);
      expect(b.linkTo('p=p3')).toBe('https://script.google.com/macros/s/ID/exec?p=p3');
    } finally {
      delete g.google;
      delete g.window;
    }
  });
});
