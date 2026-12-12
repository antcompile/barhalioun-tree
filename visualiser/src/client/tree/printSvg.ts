import type { ModelIndex } from '../state/modelIndex';
import { buildVisible, type VNode } from './visible';
import { layout } from './layout';
import { entryBox, M, spouseTop, type NameMode } from './metrics';
import { buildEdges } from './edges';
import { barPath, shapePath, symbolFor } from './markers';

export type PaperSize = 'A4' | 'A3';
export const PAPER: Record<PaperSize, { w: number; h: number }> = { A4: { w: 297, h: 210 }, A3: { w: 420, h: 297 } };

export interface PrintOptions {
  rootIds: string[];
  mode: NameMode;
  rtl: boolean;
  title: string;
  dateLine: string;
  paper: PaperSize;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const SERIF = 'Literata, Georgia, serif';
const SANS = '"IBM Plex Sans", system-ui, sans-serif';
const ARABIC = '"Noto Naskh Arabic", "Geeza Pro", Tahoma, sans-serif';

export function allBelow(index: ModelIndex, rootIds: string[]): Set<string> {
  const out = new Set<string>();
  const stack = [...rootIds];
  while (stack.length) {
    const id = stack.pop()!;
    const p = index.byId.get(id);
    if (!p || !p.childIds.length) continue;
    out.add(id);
    stack.push(...p.childIds);
  }
  return out;
}

export function branchSvg(index: ModelIndex, o: PrintOptions): { svg: string; entries: number } {
  const root = buildVisible(index, o.rootIds, allBelow(index, o.rootIds));
  const boxes = new Map<string, ReturnType<typeof entryBox>>();
  const L = layout<VNode>(root, {
    orientation: 'h',
    rtl: o.rtl,
    skipRoot: true,
    size: (n) => {
      const b = entryBox(n.data.person!, index, false, 0, o.mode, o.rtl);
      boxes.set(n.data.id, b);
      return { w: b.w, h: b.h };
    },
  });
  const edges = buildEdges(L as never);
  const head = 56;
  const pad = 16;
  const b = L.bounds;
  const vx = b.x0 - pad;
  const vy = b.y0 - pad - head;
  const vw = b.x1 - b.x0 + 2 * pad;
  const vh = b.y1 - b.y0 + 2 * pad + head;
  const paper = PAPER[o.paper];
  const anchor = o.rtl ? 'end' : 'start';
  const parts: string[] = [];
  const ruleD = L.bands.map((band) => {
    const x = o.rtl ? -(band.start - L.gapDepth / 2) : band.start - L.gapDepth / 2;
    return `M${x},${b.y0 - pad}V${b.y1 + pad}`;
  });
  parts.push(`<path d="${ruleD.join('')}" fill="none" stroke="#d5c4af" stroke-width="0.5"/>`);
  parts.push(`<path d="${edges.map((e) => e.d).join('')}" fill="none" stroke="#837562" stroke-width="1"/>`);
  for (const n of L.nodes) {
    const p = n.node.data.person!;
    const box = boxes.get(n.id)!;
    const x = (v: number) => (o.rtl ? n.x + n.w - v : n.x + v);
    const spec = symbolFor(p);
    const cx = x(M.symbolX);
    const cy = n.y + M.nameMid;
    const fill = spec.filled ? '#1e1b17' : 'none';
    const dash = spec.dotted ? ' stroke-dasharray="1.5 1.5"' : '';
    parts.push(`<path d="${shapePath(spec.kind, cx, cy)}" fill="${fill}" stroke="#1e1b17" stroke-width="1.2"${dash}/>`);
    if (spec.bar) parts.push(`<path d="${barPath(cx, cy)}" stroke="#1e1b17" stroke-width="1.5"/>`);
    const nameFont = box.names.mainAr ? ARABIC : SERIF;
    parts.push(`<text x="${x(M.textX)}" y="${n.y + M.nameBaseline}" text-anchor="${anchor}" font-family='${nameFont}' font-size="16" font-weight="500" fill="#1e1b17">${esc(box.names.main)}</text>`);
    if (box.names.alt) {
      const f = box.names.altAr ? ARABIC : SERIF;
      parts.push(`<text x="${x(M.textX)}" y="${n.y + M.nameLine + M.altBaseline}" text-anchor="${anchor}" font-family='${f}' font-size="13" fill="#514535">${esc(box.names.alt)}</text>`);
    }
    if (box.years) {
      parts.push(`<text x="${x(M.textX)}" y="${n.y + M.yearsBaseline + box.altH}" text-anchor="${anchor}" font-family='${SANS}' font-size="12" fill="#514535">${esc(box.years)}</text>`);
    }
    box.spouses.forEach((s, i) => {
      const top = n.y + spouseTop(box, i);
      const label = box.spouses.length > 1 ? `${s.order}. ${s.name}` : s.name;
      parts.push(`<text x="${x(M.textX + M.spouseIndent)}" y="${top + 14}" text-anchor="${anchor}" font-family='${SANS}' font-size="13" fill="#1e1b17">= ${esc(label)}</text>`);
    });
  }
  const tx = o.rtl ? b.x1 : b.x0;
  parts.push(`<text x="${tx}" y="${b.y0 - pad - head + 26}" text-anchor="${anchor}" font-family='${o.rtl ? ARABIC : SERIF}' font-size="22" font-weight="600" fill="#1e1b17">${esc(o.title)}</text>`);
  parts.push(`<text x="${tx}" y="${b.y0 - pad - head + 46}" text-anchor="${anchor}" font-family='${SANS}' font-size="12" fill="#514535">${esc(o.dateLine)}</text>`);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${paper.w}mm" height="${paper.h}mm" viewBox="${vx} ${vy} ${vw} ${vh}" preserveAspectRatio="xMidYMin meet" direction="${o.rtl ? 'rtl' : 'ltr'}">` +
    `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#ffffff"/>` +
    parts.join('') +
    `</svg>`;
  return { svg, entries: L.nodes.length };
}
