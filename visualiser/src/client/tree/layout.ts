import type { HierarchyNode } from 'd3-hierarchy';


export interface Size {
  w: number;
  h: number;
}

export interface LayoutOptions<T> {
  orientation: 'h' | 'v';
  rtl: boolean;
  size: (n: HierarchyNode<T>) => Size;
  gapBreadth?: number;
  gapDepth?: number;
  gapRoots?: number;
  skipRoot?: boolean;
  parentAlign?: 'first' | 'centre';
  gapBefore?: (topIndex: number) => number;
}

export interface LaidNode<T> {
  id: string;
  node: HierarchyNode<T>;
  depth: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Band {
  depth: number;
  start: number;
  size: number;
}

export interface LayoutResult<T> {
  orientation: 'h' | 'v';
  rtl: boolean;
  nodes: LaidNode<T>[];
  byId: Map<string, LaidNode<T>>;
  bands: Band[];
  gapDepth: number;
  bounds: { x0: number; y0: number; x1: number; y1: number };
}

export function layout<T extends { id: string }>(root: HierarchyNode<T>, opts: LayoutOptions<T>): LayoutResult<T> {
  const horizontal = opts.orientation === 'h';
  const gapB = opts.gapBreadth ?? (horizontal ? 8 : 16);
  const gapD = opts.gapDepth ?? (horizontal ? 40 : 36);
  const gapRoots = opts.gapRoots ?? 32;
  const skip = !!opts.skipRoot;
  const depthOf = (n: HierarchyNode<T>) => n.depth - (skip ? 1 : 0);

  const all: HierarchyNode<T>[] = [];
  root.each((n) => {
    if (!(skip && n === root)) all.push(n);
  });
  const sizes = new Map<HierarchyNode<T>, Size>();
  for (const n of all) sizes.set(n, opts.size(n));
  const bSize = (n: HierarchyNode<T>) => (horizontal ? sizes.get(n)!.h : sizes.get(n)!.w);
  const dSize = (n: HierarchyNode<T>) => (horizontal ? sizes.get(n)!.w : sizes.get(n)!.h);

  let maxDepth = 0;
  for (const n of all) maxDepth = Math.max(maxDepth, depthOf(n));
  const thick = new Array(maxDepth + 1).fill(0);
  for (const n of all) thick[depthOf(n)] = Math.max(thick[depthOf(n)], dSize(n));
  const bands: Band[] = [];
  let acc = 0;
  for (let d = 0; d <= maxDepth; d++) {
    bands.push({ depth: d, start: acc, size: thick[d] + gapD });
    acc += thick[d] + gapD;
  }

  const pos = new Map<HierarchyNode<T>, number>();
  const mod = new Map<HierarchyNode<T>, number>();
  const bottom = new Array(maxDepth + 1).fill(-gapB);
  const subMax = new Map<HierarchyNode<T>, number>();

  const place = (n: HierarchyNode<T>, minStart: number) => {
    const d = depthOf(n);
    const size = bSize(n);
    const kids = n.children ?? [];
    let deepest = d;
    if (!kids.length) {
      const start = Math.max(bottom[d] + gapB, minStart);
      pos.set(n, start);
      bottom[d] = start + size;
      subMax.set(n, d);
      return;
    }
    for (const k of kids) {
      place(k, -Infinity);
      deepest = Math.max(deepest, subMax.get(k)!);
    }
    const first = kids[0];
    const last = kids[kids.length - 1];
    const align = opts.parentAlign ?? (horizontal ? 'first' : 'centre');
    let start = align === 'first' ? pos.get(first)! : (pos.get(first)! + pos.get(last)!) / 2;
    const floor = Math.max(bottom[d] + gapB, minStart);
    if (start < floor) {
      const delta = floor - start;
      for (const k of kids) pos.set(k, pos.get(k)! + delta);
      for (const k of kids) mod.set(k, (mod.get(k) ?? 0) + delta);
      for (let dd = d + 1; dd <= deepest; dd++) bottom[dd] += delta;
      start = floor;
    }
    pos.set(n, start);
    bottom[d] = Math.max(bottom[d], start + size);
    subMax.set(n, deepest);
  };

  const tops = skip ? root.children ?? [] : [root];
  for (let i = 0; i < tops.length; i++) {
    let minStart = -Infinity;
    if (i > 0) {
      let b = -Infinity;
      for (const v of bottom) b = Math.max(b, v);
      const gap = opts.gapBefore?.(i) ?? gapRoots;
      minStart = b + gap;
      for (let d = 0; d < bottom.length; d++) bottom[d] = Math.max(bottom[d], b + gap - gapB);
    }
    place(tops[i], minStart);
  }

  const finalPos = new Map<HierarchyNode<T>, number>();
  const walk = (n: HierarchyNode<T>, inherited: number) => {
    finalPos.set(n, pos.get(n)! + inherited);
    const pass = inherited + (mod.get(n) ?? 0);
    for (const k of n.children ?? []) walk(k, pass);
  };
  for (const t of tops) walk(t, 0);

  const nodes: LaidNode<T>[] = [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const n of all) {
    const s = sizes.get(n)!;
    const b = finalPos.get(n)!;
    const dStart = bands[depthOf(n)].start;
    let x = horizontal ? dStart : b;
    const y = horizontal ? b : dStart;
    if (opts.rtl) x = -(x + s.w);
    nodes.push({ id: n.data.id, node: n, depth: depthOf(n), x, y, w: s.w, h: s.h });
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x + s.w);
    y1 = Math.max(y1, y + s.h);
  }
  if (!nodes.length) x0 = y0 = x1 = y1 = 0;
  return {
    orientation: opts.orientation,
    rtl: opts.rtl,
    nodes,
    byId: new Map(nodes.map((n) => [n.id, n])),
    bands,
    gapDepth: gapD,
    bounds: { x0, y0, x1, y1 },
  };
}
