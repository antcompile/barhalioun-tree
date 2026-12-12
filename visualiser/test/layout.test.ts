import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Model } from '../src/shared/model';
import { indexModel, type ModelIndex } from '../src/client/state/modelIndex';
import { buildVisible, type VNode } from '../src/client/tree/visible';
import { layout, type LayoutResult } from '../src/client/tree/layout';
import { entryBox } from '../src/client/tree/metrics';
import { buildEdges } from '../src/client/tree/edges';
import { cullNodes } from '../src/client/tree/render';

const model: Model = JSON.parse(readFileSync(resolve(__dirname, 'fixtures/synthetic/demo-model.json'), 'utf8'));
const index = indexModel(model);
const largest = [...model.families].sort((a, b) => b.personCount - a.personCount)[0];

function everyoneExpanded(ix: ModelIndex): Set<string> {
  return new Set(ix.model.people.filter((p) => p.childIds.length).map((p) => p.id));
}

function run(opts: { orientation: 'h' | 'v'; rtl: boolean; familyId?: string; expanded?: Set<string> }): LayoutResult<VNode> {
  const fam = model.families.find((f) => f.id === (opts.familyId ?? largest.id))!;
  const root = buildVisible(index, fam.rootIds, opts.expanded ?? everyoneExpanded(index));
  return layout<VNode>(root, {
    orientation: opts.orientation,
    rtl: opts.rtl,
    skipRoot: true,
    size: (n) => {
      const b = entryBox(n.data.person!, index, n.data.hasChildren, n.data.hidden);
      return { w: b.w, h: b.h };
    },
  });
}

function overlaps(L: LayoutResult<VNode>): string[] {
  const sorted = [...L.nodes].sort((a, b) => a.x - b.x);
  const bad: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i];
    for (let j = i + 1; j < sorted.length && sorted[j].x < a.x + a.w; j++) {
      const b = sorted[j];
      if (a.y < b.y + b.h && b.y < a.y + a.h) bad.push(`${a.id}/${b.id}`);
    }
  }
  return bad;
}

describe('layout', () => {
  for (const orientation of ['h', 'v'] as const) {
    for (const rtl of [false, true]) {
      it(`no two entries overlap, largest family fully expanded (${orientation}, rtl=${rtl})`, () => {
        const L = run({ orientation, rtl });
        expect(L.nodes.length).toBe(largest.personCount);
        expect(overlaps(L)).toEqual([]);
      });
    }
  }

  it('keeps every family free of overlaps in its default state', () => {
    for (const f of model.families) {
      const expanded = new Set(model.people.filter((p) => p.familyId === f.id && p.generation <= 2 && p.childIds.length).map((p) => p.id));
      expect(overlaps(run({ orientation: 'h', rtl: false, familyId: f.id, expanded }))).toEqual([]);
    }
  });

  it('children keep the given order along the sibling axis', () => {
    for (const orientation of ['h', 'v'] as const) {
      const L = run({ orientation, rtl: false });
      for (const n of L.nodes) {
        const kids = n.node.data.person!.childIds.map((id) => L.byId.get(id)!);
        for (let i = 1; i < kids.length; i++) {
          if (orientation === 'h') expect(kids[i].y).toBeGreaterThan(kids[i - 1].y);
          else expect(kids[i].x).toBeGreaterThan(kids[i - 1].x);
        }
      }
    }
  });

  it('places each generation on its own band', () => {
    const L = run({ orientation: 'h', rtl: false });
    for (const n of L.nodes) {
      const band = L.bands[n.depth];
      expect(n.x).toBe(band.start);
      expect(n.x + n.w).toBeLessThanOrEqual(band.start + band.size);
    }
  });

  it('the mirrored layout is the exact mirror', () => {
    for (const orientation of ['h', 'v'] as const) {
      const ltr = run({ orientation, rtl: false });
      const rtl = run({ orientation, rtl: true });
      for (const n of ltr.nodes) {
        const m = rtl.byId.get(n.id)!;
        expect(m.x).toBeCloseTo(-(n.x + n.w), 6);
        expect(m.y).toBeCloseTo(n.y, 6);
      }
    }
  });

  it('connectors are built for every parent with visible children', () => {
    const L = run({ orientation: 'h', rtl: false });
    const parents = L.nodes.filter((n) => n.node.children?.length).length;
    expect(buildEdges(L as LayoutResult<unknown>).length).toBe(parents);
  });

  it('benchmark: layout time and DOM estimate', () => {
    const t0 = performance.now();
    const runs = 10;
    let L!: LayoutResult<VNode>;
    for (let i = 0; i < runs; i++) L = run({ orientation: 'h', rtl: false });
    const perLayout = (performance.now() - t0) / runs;

    const allExpanded = everyoneExpanded(index);
    const t1 = performance.now();
    let total = 0;
    for (const f of model.families) total += run({ orientation: 'h', rtl: false, familyId: f.id, expanded: allExpanded }).nodes.length;
    const allFamilies = performance.now() - t1;

    const viewports = [
      { w: 360, h: 640 },
      { w: 1280, h: 800 },
      { w: 1920, h: 1080 },
    ];
    const elementsPerEntry = (id: string) => {
      const p = index.byId.get(id)!;
      const years = p.birth?.year || p.death?.year ? 1 : 0;
      const spouseGroup = index.spousesOf(id).length * 3;
      const toggleGroup = p.childIds.length ? 3 : 0;
      const edgePath = p.childIds.length ? 1 : 0;
      return 4 + years + (p.role ? 1 : 0) + spouseGroup + toggleGroup + edgePath;
    };
    let worst = 0;
    for (const vp of viewports) {
      for (const k of [0.5, 0.8, 1]) {
        const margin = 160 / k;
        const vw = vp.w / k;
        const vh = vp.h / k;
        for (let y = L.bounds.y0; y < L.bounds.y1; y += vh / 2) {
          for (let x = L.bounds.x0; x < L.bounds.x1; x += vw / 2) {
            const nodes = cullNodes(L.nodes, { x0: x - margin, y0: y - margin, x1: x + vw + margin, y1: y + vh + margin });
            const est = nodes.reduce((s, n) => s + elementsPerEntry(n.id), 0) + nodes.length + 20;
            worst = Math.max(worst, est);
          }
        }
      }
    }
    console.log(
      `layout ${largest.personCount} people fully expanded: ${perLayout.toFixed(1)} ms; all ${total} people: ${allFamilies.toFixed(1)} ms; worst DOM estimate at mid and near zoom: ${worst} elements (far zoom uses 6 paths)`,
    );
    expect(perLayout).toBeLessThan(50);
    expect(worst).toBeLessThan(1500);
  });
});
