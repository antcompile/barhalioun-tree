import type { LaidNode, LayoutResult } from './layout';
import { M } from './metrics';


const R = 4;

interface Geo {
  map: (b: number, d: number) => [number, number];
  anchorB: (n: LaidNode<unknown>) => number;
  depthStart: (n: LaidNode<unknown>) => number;
  depthEnd: (n: LaidNode<unknown>) => number;
  gutter: (depth: number) => number;
}

export function geometry(L: LayoutResult<unknown>): Geo {
  const h = L.orientation === 'h';
  const rtl = L.rtl;
  const map = (b: number, d: number): [number, number] => (h ? [rtl ? -d : d, b] : [rtl ? -b : b, d]);
  const bStart = (n: LaidNode<unknown>) => (h ? n.y : rtl ? -n.x - n.w : n.x);
  return {
    map,
    anchorB: (n) => bStart(n) + (h ? M.nameMid : M.symbolX),
    depthStart: (n) => L.bands[n.depth].start,
    depthEnd: (n) => L.bands[n.depth].start + (h ? n.w : n.h) + 2,
    gutter: (depth) => L.bands[depth].start - L.gapDepth / 2,
  };
}

class PathBuilder {
  parts: string[] = [];
  constructor(private map: Geo['map']) {}
  private p(b: number, d: number) {
    const [x, y] = this.map(b, d);
    return `${round(x)},${round(y)}`;
  }
  M(b: number, d: number) { this.parts.push('M' + this.p(b, d)); return this; }
  L(b: number, d: number) { this.parts.push('L' + this.p(b, d)); return this; }
  Q(cb: number, cd: number, b: number, d: number) { this.parts.push('Q' + this.p(cb, cd) + ' ' + this.p(b, d)); return this; }
  toString() { return this.parts.join(''); }
}

const round = (v: number) => Math.round(v * 10) / 10;

interface Stub { b: number; far: number; side: 1 | -1 }

function joinStubs(pb: PathBuilder, stubs: Stub[], g: number) {
  if (!stubs.length) return;
  let top = Infinity, bot = -Infinity;
  for (const s of stubs) { top = Math.min(top, s.b); bot = Math.max(bot, s.b); }
  if (bot - top < 0.5) {
    for (const s of stubs) pb.M(s.b, g).L(s.b, s.far);
    return;
  }
  const atTop = stubs.filter((s) => Math.abs(s.b - top) < 0.5);
  const atBot = stubs.filter((s) => Math.abs(s.b - bot) < 0.5);
  const mids = stubs.filter((s) => s.b - top >= 0.5 && bot - s.b >= 0.5);
  const r = Math.min(R, (bot - top) / 2);
  const rFor = (s: Stub) => Math.min(r, Math.abs(s.far - g));
  if (atTop.length === 1) {
    const s = atTop[0];
    const rr = rFor(s);
    pb.M(top, s.far).L(top, g + s.side * rr).Q(top, g, top + rr, g);
  } else {
    for (const s of atTop) pb.M(top, g).L(top, s.far);
    pb.M(top, g);
  }
  if (atBot.length === 1) {
    const s = atBot[0];
    const rr = rFor(s);
    pb.L(bot - rr, g).Q(bot, g, bot, g + s.side * rr).L(bot, s.far);
  } else {
    pb.L(bot, g);
    for (const s of atBot) pb.M(bot, g).L(bot, s.far);
  }
  for (const s of mids) pb.M(s.b, g).L(s.b, s.far);
}

export interface EdgeGroup {
  parentId: string;
  d: string;
  box: { x0: number; y0: number; x1: number; y1: number };
}

export function buildEdges(L: LayoutResult<unknown>): EdgeGroup[] {
  const geo = geometry(L);
  const out: EdgeGroup[] = [];
  for (const parent of L.nodes) {
    const kids = (parent.node.children ?? []).map((c) => L.byId.get((c.data as { id: string }).id)).filter((k): k is LaidNode<unknown> => !!k);
    if (!kids.length) continue;
    const g = geo.gutter(parent.depth + 1);
    const stubs: Stub[] = [{ b: geo.anchorB(parent), far: geo.depthEnd(parent), side: -1 }];
    for (const k of kids) stubs.push({ b: geo.anchorB(k), far: geo.depthStart(k), side: 1 });
    const pb = new PathBuilder(geo.map);
    joinStubs(pb, stubs, g);
    let x0 = parent.x, y0 = parent.y, x1 = parent.x + parent.w, y1 = parent.y + parent.h;
    for (const k of kids) {
      x0 = Math.min(x0, k.x); y0 = Math.min(y0, k.y);
      x1 = Math.max(x1, k.x + k.w); y1 = Math.max(y1, k.y + k.h);
    }
    out.push({ parentId: parent.id, d: pb.toString(), box: { x0, y0, x1, y1 } });
  }
  return out;
}

export function buildThread(L: LayoutResult<unknown>, chain: string[]): string {
  const geo = geometry(L);
  const pb = new PathBuilder(geo.map);
  for (let i = 0; i + 1 < chain.length; i++) {
    const parent = L.byId.get(chain[i]);
    const child = L.byId.get(chain[i + 1]);
    if (!parent || !child) continue;
    const g = geo.gutter(child.depth);
    joinStubs(pb, [
      { b: geo.anchorB(parent), far: geo.depthEnd(parent), side: -1 },
      { b: geo.anchorB(child), far: geo.depthStart(child), side: 1 },
    ], g);
  }
  return pb.toString();
}

export function marriageCurve(L: LayoutResult<unknown>, a: string, b: string): string | null {
  const A = L.byId.get(a);
  const B = L.byId.get(b);
  if (!A || !B) return null;
  const geo = geometry(L);
  const pa = geo.map(geo.anchorB(A), (geo.depthStart(A) + geo.depthEnd(A)) / 2);
  const pbb = geo.map(geo.anchorB(B), (geo.depthStart(B) + geo.depthEnd(B)) / 2);
  const mx = (pa[0] + pbb[0]) / 2;
  const my = (pa[1] + pbb[1]) / 2;
  const dx = pbb[0] - pa[0];
  const dy = pbb[1] - pa[1];
  const len = Math.hypot(dx, dy) || 1;
  const bend = Math.min(120, len * 0.25);
  const cx = mx + (-dy / len) * bend;
  const cy = my + (dx / len) * bend;
  return `M${round(pa[0])},${round(pa[1])}Q${round(cx)},${round(cy)} ${round(pbb[0])},${round(pbb[1])}`;
}
