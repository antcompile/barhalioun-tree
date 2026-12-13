import { select, type Selection } from 'd3-selection';
import type { ZoomTransform } from 'd3-zoom';
import { rootsFor, VILLAGE, type State, type TreeFilters } from '../state/store';
import { passesTree, treeFilterCount } from '../search/filter';
import { inWindow } from '../state/timeline';
import { Overview } from './overview';
import { familyTitle } from '../state/people';
import type { ModelIndex } from '../state/modelIndex';
import { t } from '../i18n';
import { buildVisible, type VNode } from './visible';
import { layout, type LaidNode, type LayoutResult } from './layout';
import { altWidth, entryBox, M, mainWidth, spouseTop, type EntryBox, type NameMode } from './metrics';
import { buildEdges, buildThread, marriageCurve, type EdgeGroup } from './edges';
import { bandRects, type BandRect } from './bands';
import { barPath, shapePath, symbolFor, symbolLabel } from './markers';
import { ancestorSet, descendantSet, focusSet, lineage, pathBetween, stepBetween } from './focus';
import { makeCamera, MAX_K, MIN_K, READABLE_K, zoomIdentity, type Camera } from './zoom';
import { FONT_SMALL, textWidth, resetMeasure } from './measure';
import { inlineX, anchor } from './mirror';

const SVG = 'http://www.w3.org/2000/svg';

export type Lod = 'block' | 'far' | 'mid' | 'near';
export const BLOCK_K = 0.12;
export function lodFor(k: number, village = false): Lod {
  if (village && k < BLOCK_K) return 'block';
  if (k < 0.5) return 'far';
  if (k < 0.8) return 'mid';
  return 'near';
}

const CULL_MARGIN_PX = 160;
const FAR_SYMBOL_SIZE = 18;
const GENERATION_LABEL_MIN_PX = 130;
export const TOGGLE_HIT_PX = 44;
const FAMILY_GAP = 140;
const HEADER_PX = 18;

export interface FamilyBlock {
  familyId: string;
  title: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  hx: number;
  hy: number;
}

export interface RendererCallbacks {
  onSelect(id: string): void;
  onToggle(id: string): void;
  onJump(id: string): void;
  onNavigate?(id: string): void;
  onMenu?(id: string, x: number, y: number): void;
}

const LONG_PRESS_MS = 550;
const LONG_PRESS_SLOP_PX = 8;
const MATCH_RING_R = 14;

type Laid = LaidNode<VNode>;
type Rect = { x0: number; y0: number; x1: number; y1: number };

export function cullNodes<T>(nodes: LaidNode<T>[], view: Rect): LaidNode<T>[] {
  return nodes.filter((n) => n.x + n.w >= view.x0 && n.x <= view.x1 && n.y + n.h >= view.y0 && n.y <= view.y1);
}

export class TreeRenderer {
  private host: HTMLElement;
  private svgEl: SVGSVGElement;
  private world: Selection<SVGGElement, unknown, null, undefined>;
  private layers: Record<'bands' | 'blocks' | 'edges' | 'curves' | 'far' | 'thread' | 'entries' | 'headers', Selection<SVGGElement, unknown, null, undefined>>;
  private labels: HTMLDivElement;
  private camera: Camera;
  private cb: RendererCallbacks;

  private L: LayoutResult<VNode> | null = null;
  private boxes = new Map<string, EntryBox>();
  private edges: EdgeGroup[] = [];
  private bands: BandRect[] = [];
  private farPaths: { filled: string; hollow: string; dotted: string; bars: string; edges: string; dim: string } | null = null;
  private blocks: FamilyBlock[] = [];
  private filterOut: Set<string> | null = null;
  private filterVersion = 0;
  private drawnFilter = -1;
  private overview: Overview | null = null;
  private focus: Set<string> | null = null;
  private matchSet: Set<string> = new Set();
  private hiddenMatches = new Map<string, number>();
  private pendingFocus: string | null = null;
  private press: { id: string; x: number; y: number; timer: number } | null = null;
  private suppressClick = false;
  private layoutVersion = 0;
  private drawnVersion = -1;
  private drawnLod: Lod | null = null;
  private frame = 0;
  private resizeObs: ResizeObserver | null = null;

  private last: {
    index: ModelIndex | null;
    familyId: string | null;
    expanded: Set<string> | null;
    orientation: string;
    rtl: boolean;
    selection: string | null;
    showCurves: boolean;
    cameraNonce: number;
    nameMode: NameMode;
    highlight: string;
    path: State['path'];
    matches: string[] | null;
    lang: string;
    treeFilters: TreeFilters | null;
    timeYear: number | null;
  } = {
    index: null,
    familyId: null,
    expanded: null,
    orientation: '',
    rtl: false,
    selection: null,
    showCurves: false,
    cameraNonce: 0,
    nameMode: 'latin',
    highlight: 'both',
    path: null,
    matches: null,
    lang: '',
    treeFilters: null,
    timeYear: null,
  };

  constructor(host: HTMLElement, cb: RendererCallbacks) {
    this.host = host;
    this.cb = cb;
    this.svgEl = document.createElementNS(SVG, 'svg') as SVGSVGElement;
    this.svgEl.setAttribute('class', 'canvas');
    this.svgEl.setAttribute('role', 'group');
    host.appendChild(this.svgEl);
    const svg = select(this.svgEl);
    this.world = svg.append('g').attr('class', 'world');
    const layer = (name: string) => this.world.append('g').attr('class', `layer-${name}`);
    this.layers = {
      bands: layer('bands'),
      blocks: layer('blocks'),
      edges: layer('edges'),
      curves: layer('curves'),
      far: layer('far'),
      entries: layer('entries'),
      thread: layer('thread'),
      headers: layer('headers'),
    };
    this.labels = document.createElement('div');
    this.labels.className = 'band-labels';
    this.labels.setAttribute('aria-hidden', 'true');
    host.appendChild(this.labels);

    this.camera = makeCamera(this.svgEl, (t) => {
      this.world.attr('transform', t.toString());
      this.schedule();
    });

    this.layers.entries.on('click', (ev: MouseEvent) => {
      if (this.suppressClick) {
        this.suppressClick = false;
        return;
      }
      this.handleActivate(ev);
    });
    this.layers.entries.on('keydown', (ev: KeyboardEvent) => {
      const entry = (ev.target as Element).closest('[data-id]');
      if (!entry) return;
      const id = entry.getAttribute('data-id')!;
      if (ev.key === 'Enter') {
        ev.preventDefault();
        this.cb.onSelect(id);
        return;
      }
      if (ev.key === ' ') {
        ev.preventDefault();
        if (entry.querySelector('[data-toggle]')) this.cb.onToggle(id);
        return;
      }
      if (ev.key === 'ContextMenu' || (ev.shiftKey && ev.key === 'F10')) {
        ev.preventDefault();
        const r = entry.getBoundingClientRect();
        this.cb.onMenu?.(id, r.left + 16, r.bottom);
        return;
      }
      const next = this.neighbour(id, ev.key);
      if (next) {
        ev.preventDefault();
        this.cb.onNavigate?.(next);
      }
    });
    this.layers.entries.on('contextmenu', (ev: MouseEvent) => {
      const entry = (ev.target as Element).closest('[data-id]');
      if (!entry) return;
      ev.preventDefault();
      this.cb.onMenu?.(entry.getAttribute('data-id')!, ev.clientX, ev.clientY);
    });
    this.layers.entries.on('pointerdown', (ev: PointerEvent) => {
      if (ev.pointerType === 'mouse') return;
      const entry = (ev.target as Element).closest('[data-id]');
      if (!entry) return;
      const id = entry.getAttribute('data-id')!;
      const timer = window.setTimeout(() => {
        if (!this.press) return;
        this.suppressClick = true;
        this.cb.onMenu?.(id, this.press.x, this.press.y);
        this.press = null;
      }, LONG_PRESS_MS);
      this.press = { id, x: ev.clientX, y: ev.clientY, timer };
    });
    const cancelPress = (ev: PointerEvent) => {
      if (!this.press) return;
      if (ev.type === 'pointermove' && Math.hypot(ev.clientX - this.press.x, ev.clientY - this.press.y) < LONG_PRESS_SLOP_PX) return;
      clearTimeout(this.press.timer);
      this.press = null;
    };
    this.svgEl.addEventListener('pointermove', cancelPress);
    this.svgEl.addEventListener('pointerup', cancelPress);
    this.svgEl.addEventListener('pointercancel', cancelPress);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObs = new ResizeObserver(() => this.schedule());
      this.resizeObs.observe(host);
    }
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(() => this.relayoutAfterFontSwap());
      document.fonts.addEventListener?.('loadingdone', () => this.relayoutAfterFontSwap());
    }
  }

  elementCount(): number {
    return this.svgEl.getElementsByTagName('*').length;
  }

  get layoutResult() {
    return this.L;
  }

  attachOverview(canvas: HTMLCanvasElement | null) {
    this.overview?.destroy();
    this.overview = canvas ? new Overview(canvas, (x, y) => this.panTo(x, y)) : null;
    this.schedule();
  }

  panTo(x: number, y: number) {
    const { w, h } = this.viewport();
    const k = this.camera.current().k;
    this.camera.set(zoomIdentity.translate(w / 2 - k * x, h / 2 - k * y).scale(k), false);
  }

  get familyBlocks(): FamilyBlock[] {
    return this.blocks;
  }

  exportSvg(): string {
    const { w, h } = this.viewport();
    const clone = this.svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', SVG);
    clone.setAttribute('width', String(w));
    clone.setAttribute('height', String(h));
    clone.setAttribute('viewBox', `0 0 ${w} ${h}`);
    clone.setAttribute('direction', this.L?.rtl ? 'rtl' : 'ltr');
    const css = Array.from(document.querySelectorAll('style'))
      .map((x) => x.textContent ?? '')
      .join('\n');
    const style = document.createElementNS(SVG, 'style');
    style.textContent = css;
    const bg = document.createElementNS(SVG, 'rect');
    bg.setAttribute('width', '100%');
    bg.setAttribute('height', '100%');
    bg.setAttribute('fill', getComputedStyle(document.documentElement).getPropertyValue('--surface').trim() || '#fff8f1');
    clone.insertBefore(bg, clone.firstChild);
    clone.insertBefore(style, clone.firstChild);
    return new XMLSerializer().serializeToString(clone);
  }

  destroy() {
    this.overview?.destroy();
    cancelAnimationFrame(this.frame);
    this.resizeObs?.disconnect();
    this.svgEl.remove();
    this.labels.remove();
  }

  private handleActivate(ev: Event) {
    const target = ev.target as Element;
    const toggle = target.closest('[data-toggle]');
    if (toggle) {
      ev.stopPropagation();
      this.cb.onToggle(toggle.getAttribute('data-toggle')!);
      return;
    }
    const jump = target.closest('[data-jump]');
    if (jump) {
      ev.stopPropagation();
      this.cb.onJump(jump.getAttribute('data-jump')!);
      return;
    }
    const entry = target.closest('[data-id]');
    if (entry) this.cb.onSelect(entry.getAttribute('data-id')!);
  }

  private relayoutAfterFontSwap() {
    if (!this.last.index) return;
    resetMeasure();
    this.relayout(null);
    this.schedule();
  }

  update(s: State) {
    const index = s.index;
    if (!index || !s.familyId) return;
    const rtl = s.lang === 'ar';
    const structural =
      index !== this.last.index ||
      s.familyId !== this.last.familyId ||
      s.expanded !== this.last.expanded ||
      s.orientation !== this.last.orientation ||
      rtl !== this.last.rtl ||
      s.lang !== this.last.lang ||
      s.nameMode !== this.last.nameMode ||
      s.matches !== this.last.matches;
    if (s.treeFilters !== this.last.treeFilters || s.timeYear !== this.last.timeYear || index !== this.last.index) {
      this.last.treeFilters = s.treeFilters;
      this.last.timeYear = s.timeYear;
      this.filterOut = null;
      const year = s.timeYear;
      if (treeFilterCount(s.treeFilters) || year !== null) {
        this.filterOut = new Set();
        for (const p of index.model.people) if (!passesTree(p, s.treeFilters) || (year !== null && !inWindow(p, year))) this.filterOut.add(p.id);
      }
      this.filterVersion++;
      this.farPaths = null;
      this.drawnVersion = -1;
    }
    const familyChanged = s.familyId !== this.last.familyId || index !== this.last.index;
    Object.assign(this.last, {
      index,
      familyId: s.familyId,
      expanded: s.expanded,
      orientation: s.orientation,
      rtl,
      lang: s.lang,
      nameMode: s.nameMode,
      matches: s.matches,
    });
    if (structural) {
      this.matchSet = new Set(s.matches ?? []);
      this.svgEl.setAttribute('aria-label', t.tree);
      this.relayout(familyChanged ? null : s.anchorId);
    }

    if (structural || s.selection !== this.last.selection || s.highlight !== this.last.highlight || s.path !== this.last.path) {
      this.last.selection = s.selection;
      this.last.highlight = s.highlight;
      this.last.path = s.path;
      this.focus = this.computeFocus(index, s);
      this.drawThread();
      this.drawCurves();
      this.drawnVersion = -1;
    }
    if (s.showCurves !== this.last.showCurves) {
      this.last.showCurves = s.showCurves;
      this.drawCurves();
    }
    if (s.camera && s.camera.nonce !== this.last.cameraNonce) {
      this.last.cameraNonce = s.camera.nonce;
      const c = s.camera;
      if (c.kind === 'fit') this.fit();
      else if (c.kind === 'root') this.toRoot();
      else if (c.kind === 'initial') this.initialView();
      else if (c.kind === 'centre' && c.id) this.centreOn(c.id);
    }
    if (s.focusId) this.pendingFocus = s.focusId;
    this.schedule();
  }

  private computeFocus(index: ModelIndex, s: State): Set<string> | null {
    if (s.path?.to) {
      const p = pathBetween(index, s.path.from, s.path.to);
      return p ? new Set(p) : new Set([s.path.from, s.path.to]);
    }
    if (!s.selection) return null;
    if (s.highlight === 'ancestors') {
      const set = ancestorSet(index, s.selection);
      set.add(s.selection);
      return set;
    }
    if (s.highlight === 'descendants') {
      const set = descendantSet(index, s.selection);
      set.add(s.selection);
      return set;
    }
    return focusSet(index, s.selection);
  }

  private neighbour(id: string, key: string): string | null {
    const L = this.L;
    if (!L) return null;
    const n = L.byId.get(id);
    if (!n) return null;
    const h = L.orientation === 'h';
    const rtl = L.rtl;
    let move: 'parent' | 'child' | 'prev' | 'next' | null = null;
    const fwd = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (h) {
      if (key === fwd) move = 'child';
      else if (key === back) move = 'parent';
      else if (key === 'ArrowDown') move = 'next';
      else if (key === 'ArrowUp') move = 'prev';
    } else {
      if (key === 'ArrowDown') move = 'child';
      else if (key === 'ArrowUp') move = 'parent';
      else if (key === fwd) move = 'next';
      else if (key === back) move = 'prev';
    }
    if (!move) return null;
    const node = n.node;
    if (move === 'parent') return node.parent && node.parent.data.person ? node.parent.data.id : null;
    if (move === 'child') return node.children?.[0]?.data.id ?? null;
    const sibs = node.parent?.children ?? [];
    const i = sibs.indexOf(node);
    const j = move === 'next' ? i + 1 : i - 1;
    return sibs[j]?.data.id ?? null;
  }

  private relayout(keepStillId: string | null) {
    const { index, familyId, expanded, orientation, rtl } = this.last;
    if (!index || !familyId || !expanded) return;
    const rootIds = rootsFor(index, familyId);
    if (!rootIds.length) return;
    const village = familyId === VILLAGE;
    const familyStarts = new Set<number>();
    if (village) {
      let at = 0;
      for (const f of index.model.families) {
        if (at > 0) familyStarts.add(at);
        at += f.rootIds.length;
      }
    }

    const t = this.camera.current();
    const before = keepStillId && this.L ? this.L.byId.get(keepStillId) : undefined;
    const stillScreen: [number, number] | null = before ? [t.applyX(before.x), t.applyY(before.y)] : null;

    const root = buildVisible(index, rootIds, expanded);
    this.hiddenMatches.clear();
    if (this.matchSet.size) {
      const visible = new Set(root.descendants().map((d) => d.data.id));
      for (const m of this.matchSet) {
        if (visible.has(m)) continue;
        let cur = index.byId.get(m)?.parentId;
        while (cur && !visible.has(cur)) cur = index.byId.get(cur)?.parentId;
        if (cur) this.hiddenMatches.set(cur, (this.hiddenMatches.get(cur) ?? 0) + 1);
      }
    }
    const mode = this.last.nameMode;
    this.boxes.clear();
    this.L = layout<VNode>(root, {
      orientation: orientation as 'h' | 'v',
      rtl,
      skipRoot: true,
      gapBefore: village ? (i) => (familyStarts.has(i) ? FAMILY_GAP : 32) : undefined,
      size: (n) => {
        const v = n.data;
        const box = entryBox(v.person!, index, v.hasChildren, v.hidden, mode, rtl);
        const hm = this.hiddenMatches.get(v.id);
        if (hm) box.w += Math.ceil(textWidth(String(hm), FONT_SMALL)) + 22;
        this.boxes.set(v.id, box);
        return { w: box.w, h: box.h };
      },
    });
    this.edges = buildEdges(this.L as LayoutResult<unknown>);
    this.bands = bandRects(this.L as LayoutResult<unknown>);
    this.blocks = village ? this.computeBlocks(index) : [];
    this.farPaths = null;
    this.layoutVersion++;
    this.updateZoomFloor();
    this.drawBands();
    this.drawThread();
    this.drawCurves();

    const after = keepStillId ? this.L.byId.get(keepStillId) : undefined;
    if (stillScreen && after) {
      const nt = zoomIdentity.translate(stillScreen[0] - t.k * after.x, stillScreen[1] - t.k * after.y).scale(t.k);
      this.camera.set(nt, false);
    }
  }

  private computeBlocks(index: ModelIndex): FamilyBlock[] {
    const L = this.L!;
    const byFamily = new Map<string, FamilyBlock>();
    for (const n of L.nodes) {
      const fid = n.node.data.person!.familyId;
      let b = byFamily.get(fid);
      if (!b) {
        b = { familyId: fid, title: familyTitle(index, fid, this.last.lang === 'ar' ? 'ar' : 'en'), x0: n.x, y0: n.y, x1: n.x + n.w, y1: n.y + n.h, hx: 0, hy: 0 };
        byFamily.set(fid, b);
      }
      b.x0 = Math.min(b.x0, n.x);
      b.y0 = Math.min(b.y0, n.y);
      b.x1 = Math.max(b.x1, n.x + n.w);
      b.y1 = Math.max(b.y1, n.y + n.h);
    }
    const out = index.model.families.map((f) => byFamily.get(f.id)).filter((b): b is FamilyBlock => !!b);
    for (const b of out) {
      if (L.orientation === 'h') {
        b.hx = L.rtl ? b.x1 : b.x0;
        b.hy = b.y0 - 24;
      } else {
        b.hx = L.rtl ? b.x1 : b.x0;
        b.hy = b.y0 - 40;
      }
    }
    return out;
  }

  private drawHeaders(k: number, lod: Lod) {
    const size = Math.max(HEADER_PX, (lod === 'block' ? 20 : 14) / k);
    const rtl = this.L?.rtl ?? false;
    this.layers.headers
      .selectAll<SVGTextElement, FamilyBlock>('text')
      .data(this.blocks, (b) => b.familyId)
      .join('text')
      .attr('class', 'family-header')
      .attr('x', (b) => (lod === 'block' ? (b.x0 + b.x1) / 2 : b.hx))
      .attr('y', (b) => (lod === 'block' ? (b.y0 + b.y1) / 2 : b.hy))
      .attr('text-anchor', lod === 'block' ? 'middle' : anchor(rtl))
      .attr('dominant-baseline', lod === 'block' ? 'middle' : 'auto')
      .attr('font-size', size)
      .text((b) => b.title);
    this.layers.blocks
      .selectAll<SVGRectElement, FamilyBlock>('rect')
      .data(lod === 'block' ? this.blocks : [], (b) => b.familyId)
      .join('rect')
      .attr('class', 'family-block')
      .attr('x', (b) => b.x0)
      .attr('y', (b) => b.y0)
      .attr('width', (b) => b.x1 - b.x0)
      .attr('height', (b) => b.y1 - b.y0);
  }

  private viewport(): { w: number; h: number } {
    return { w: this.host.clientWidth || 360, h: this.host.clientHeight || 640 };
  }

  private fitScale(): number {
    const { w, h } = this.viewport();
    const b = this.L!.bounds;
    const pad = 24;
    return Math.min(READABLE_K * 1.5, (w - 2 * pad) / (b.x1 - b.x0 || 1), (h - 2 * pad) / (b.y1 - b.y0 || 1));
  }

  private updateZoomFloor() {
    if (!this.L) return;
    this.camera.behaviour.scaleExtent([Math.max(0.002, Math.min(MIN_K, this.fitScale() * 0.8)), MAX_K]);
  }

  fit() {
    if (!this.L) return;
    this.updateZoomFloor();
    const { w, h } = this.viewport();
    const b = this.L.bounds;
    const k = Math.max(0.002, this.fitScale());
    const tx = (w - k * (b.x0 + b.x1)) / 2;
    const ty = (h - k * (b.y0 + b.y1)) / 2;
    this.camera.set(zoomIdentity.translate(tx, ty).scale(k));
  }

  centreOn(id: string, k = Math.max(READABLE_K, this.camera.current().k)) {
    const n = this.L?.byId.get(id);
    if (!n) return;
    const { w, h } = this.viewport();
    const cx = n.x + n.w / 2;
    const cy = n.y + Math.min(n.h, M.nameLine) / 2;
    this.camera.set(zoomIdentity.translate(w / 2 - k * cx, h / 2 - k * cy).scale(k));
  }

  toRoot() {
    const first = this.L?.nodes.find((n) => n.depth === 0);
    if (first) this.placeAtInlineStart(first, true);
  }

  initialView() {
    const first = this.L?.nodes.find((n) => n.depth === 0);
    if (first) this.placeAtInlineStart(first, false);
  }

  private placeAtInlineStart(n: Laid, animate: boolean) {
    const { w, h } = this.viewport();
    const k = READABLE_K;
    const pad = 16;
    const bandLabelRoom = 28;
    let tx: number;
    let ty: number;
    if (this.L!.orientation === 'h') {
      tx = this.L!.rtl ? w - pad - k * (n.x + n.w) : pad - k * n.x;
      ty = pad + bandLabelRoom - k * n.y;
    } else {
      tx = w / 2 - k * (n.x + n.w / 2);
      ty = pad + bandLabelRoom - k * n.y;
    }
    this.camera.set(zoomIdentity.translate(tx, ty).scale(k), animate);
  }

  zoomBy(f: number) {
    this.camera.scaleBy(f);
  }

  private schedule() {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.draw();
    });
  }

  viewRect(t: ZoomTransform = this.camera.current()): Rect {
    const { w, h } = this.viewport();
    const m = CULL_MARGIN_PX;
    const [x0, y0] = t.invert([-m, -m]);
    const [x1, y1] = t.invert([w + m, h + m]);
    return { x0, y0, x1, y1 };
  }

  private draw() {
    if (!this.L) return;
    const t = this.camera.current();
    const lod = lodFor(t.k, this.blocks.length > 0);
    this.svgEl.setAttribute('data-lod', lod);
    this.drawLabels(t);
    this.drawHeaders(t.k, lod);
    const v = this.viewRect(t);
    this.drawOverview(t);

    if (lod === 'block') {
      if (this.drawnLod !== 'block') {
        this.layers.far.selectAll('*').remove();
        this.layers.entries.selectAll('*').remove();
        this.layers.edges.selectAll('*').remove();
      }
      this.drawnLod = 'block';
      return;
    }
    if (lod === 'far') {
      this.drawFar();
      return;
    }
    if (this.drawnLod === 'far' || this.drawnLod === 'block' || this.drawnVersion !== this.layoutVersion) {
      this.layers.far.selectAll('*').remove();
      this.layers.entries.selectAll('*').remove();
      this.layers.edges.selectAll('*').remove();
    }
    this.drawnLod = lod;
    this.drawnVersion = this.layoutVersion;

    const boxInView = (b: Rect) => b.x1 >= v.x0 && b.x0 <= v.x1 && b.y1 >= v.y0 && b.y0 <= v.y1;
    const edges = this.edges.filter((e) => boxInView(e.box));
    this.layers.edges
      .selectAll<SVGPathElement, EdgeGroup>('path')
      .data(edges, (e) => e.parentId)
      .join('path')
      .attr('d', (e) => e.d)
      .attr('class', (e) => (this.focus && !this.focus.has(e.parentId) ? 'edge dim' : 'edge'));

    const nodes = cullNodes(this.L.nodes, v);
    const sel = this.last.selection;
    const roving = sel && this.L.byId.has(sel) ? sel : this.pendingFocus ?? this.L.nodes.find((x) => x.depth === 0)?.id;
    this.layers.entries
      .selectAll<SVGGElement, Laid>('g.entry')
      .data(nodes, (n) => n.id)
      .join(
        (enter) => enter.append('g').each((n, i, groups) => this.buildEntry(groups[i] as SVGGElement, n)),
        (update) => update,
        (exit) => exit.remove(),
      )
      .attr('class', (n) => {
        let c = 'entry';
        if (n.id === sel) c += ' selected';
        if (this.matchSet.has(n.id)) c += ' match';
        if ((this.focus && !this.focus.has(n.id)) || this.filterOut?.has(n.id)) c += ' dim';
        return c;
      })
      .attr('tabindex', (n) => (n.id === roving ? '0' : '-1'));
    this.applyPendingFocus();
  }

  private applyPendingFocus() {
    const id = this.pendingFocus;
    if (!id) return;
    const el = this.layers.entries.node()!.querySelector(`[data-id="${CSS.escape(id)}"]`) as SVGGElement | null;
    if (el) {
      this.pendingFocus = null;
      el.focus({ preventScroll: true });
    }
  }

  isInView(id: string): boolean {
    const n = this.L?.byId.get(id);
    if (!n) return false;
    const zt = this.camera.current();
    const { w, h } = this.viewport();
    const x = zt.applyX(n.x);
    const y = zt.applyY(n.y);
    return x >= 0 && y >= 0 && x + n.w * zt.k <= w && y + M.nameLine * zt.k <= h;
  }

  focusEntry(id: string) {
    this.pendingFocus = id;
    this.schedule();
  }

  private drawOverview(zt: ZoomTransform) {
    if (!this.overview || !this.L) return;
    const { w, h } = this.viewport();
    const [x0, y0] = zt.invert([0, 0]);
    const [x1, y1] = zt.invert([w, h]);
    const sel = this.last.selection;
    this.overview.draw({
      L: this.L as LayoutResult<unknown>,
      bands: this.bands,
      version: this.layoutVersion,
      view: { x0, y0, x1, y1 },
      lineage: sel && this.last.index ? lineage(this.last.index, sel) : [],
      matches: this.matchSet,
    });
  }

  private drawFar() {
    if (this.drawnLod === 'far' && this.drawnVersion === this.layoutVersion && this.drawnFilter === this.filterVersion) return;
    this.drawnFilter = this.filterVersion;
    this.layers.entries.selectAll('*').remove();
    this.layers.edges.selectAll('*').remove();
    const fp = this.farPaths ?? (this.farPaths = this.buildFarPaths());
    const far = this.layers.far;
    far.selectAll('*').remove();
    far.append('path').attr('class', 'far-edges').attr('d', fp.edges);
    far.append('path').attr('class', 'sym filled').attr('d', fp.filled);
    far.append('path').attr('class', 'sym hollow').attr('d', fp.hollow);
    far.append('path').attr('class', 'sym dotted').attr('d', fp.dotted);
    far.append('path').attr('class', 'bar').attr('d', fp.bars);
    if (fp.dim) far.append('path').attr('class', 'sym far-dim').attr('d', fp.dim);
    this.drawnVersion = this.layoutVersion;
    this.drawnLod = 'far';
  }

  private buildEntry(g: SVGGElement, n: Laid) {
    const p = n.node.data.person!;
    const box = this.boxes.get(n.id)!;
    const rtl = this.L!.rtl;
    const ix = (x: number) => inlineX(rtl, n.w, x);
    const names = box.names;
    const nameW = mainWidth(names);
    const hm = this.hiddenMatches.get(n.id) ?? 0;
    g.setAttribute('transform', `translate(${n.x},${n.y})`);
    g.setAttribute('data-id', n.id);
    g.setAttribute('tabindex', '-1');
    g.setAttribute('role', 'button');
    g.setAttribute(
      'aria-label',
      [names.main, names.alt, box.years, symbolLabel(p, t), hm ? t.hiddenMatches(hm) : ''].filter(Boolean).join(', '),
    );

    const el = (tag: string, attrs: Record<string, string | number>, parent: Element = g) => {
      const e = document.createElementNS(SVG, tag);
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
      parent.appendChild(e);
      return e;
    };
    const textH = M.nameLine + box.altH + (box.years ? M.yearsLine : 0);
    const hitW = M.textX + Math.max(nameW, altWidth(names), box.years ? textWidth(box.years, FONT_SMALL) : 0) + 8;
    el('rect', { class: 'hit', x: rtl ? n.w - hitW : -M.padX, y: -2, width: hitW + M.padX, height: textH + 2, rx: 4 });

    const spec = symbolFor(p);
    const cx = ix(M.symbolX);
    el('path', { class: `sym ${spec.dotted ? 'dotted' : spec.filled ? 'filled' : 'hollow'}`, d: shapePath(spec.kind, cx, M.nameMid) });
    if (spec.bar) el('path', { class: 'bar', d: barPath(cx, M.nameMid) });

    el('text', { class: names.mainAr ? 'name ar' : 'name', x: ix(M.textX), y: M.nameBaseline, 'text-anchor': anchor(rtl) }).textContent =
      names.main;
    if (names.alt) {
      el('text', { class: names.altAr ? 'alt ar' : 'alt', x: ix(M.textX), y: M.nameLine + M.altBaseline, 'text-anchor': anchor(rtl) }).textContent =
        names.alt;
    }
    if (box.years) {
      el('text', { class: 'years', x: ix(M.textX), y: M.yearsBaseline + box.altH, 'text-anchor': anchor(rtl) }).textContent = box.years;
    }

    box.spouses.forEach((s, i) => this.buildSpouse(g, el, ix, rtl, box, s, i));

    if (n.node.data.hasChildren) this.buildToggle(el, ix, rtl, n, nameW, hm);
  }

  private buildSpouse(
    _g: SVGGElement,
    el: (tag: string, attrs: Record<string, string | number>, parent?: Element) => Element,
    ix: (x: number) => number,
    rtl: boolean,
    box: EntryBox,
    s: EntryBox['spouses'][number],
    i: number,
  ) {
    const top = spouseTop(box, i);
    const sw = box.spouseWidths[i];
    const sg = el('g', { class: s.targetId ? 'spouse jump' : 'spouse' });
    if (s.targetId) {
      sg.setAttribute('data-jump', s.targetId);
      sg.setAttribute('role', 'button');
      sg.setAttribute('tabindex', '-1');
      sg.setAttribute('aria-label', t.jumpTo(s.name));
    }
    const midY = top + M.spouseBoxH / 2;
    const x0 = ix(M.textX - 6);
    const x1 = ix(M.textX + M.spouseIndent);
    const bx = rtl ? x1 - sw : x1;
    const lines = `M${x0},${midY - 2}H${x1}M${x0},${midY + 2}H${x1}`;
    const rect = (ox: number, oy: number) => `M${bx + ox},${top + oy}h${sw}v${M.spouseBoxH}h${-sw}Z`;
    if (s.targetId) {
      const gx = rtl ? bx + 8 : bx + sw - 8;
      el('path', { class: 'slines', d: lines }, sg);
      el('path', { class: 'sshadow', d: rect(2, 2) }, sg);
      el('path', { class: 'sbox', d: rect(0, 0) }, sg);
      el('path', { class: 'sarrow', d: rtl ? `M${gx + 3},${top + 6}h-4v4M${gx - 1},${top + 6}l5,5` : `M${gx - 3},${top + 6}h4v4M${gx + 1},${top + 6}l-5,5` }, sg);
    } else {
      el('path', { class: 'sbox', d: lines + rect(0, 0) }, sg);
    }
    el('text', { class: 'sname', x: rtl ? x1 - M.spousePad : x1 + M.spousePad, y: top + 14, 'text-anchor': anchor(rtl) }, sg).textContent =
      box.spouses.length > 1 ? `${s.order}. ${s.name}` : s.name;
  }

  private buildToggle(
    el: (tag: string, attrs: Record<string, string | number>, parent?: Element) => Element,
    ix: (x: number) => number,
    rtl: boolean,
    n: Laid,
    nameW: number,
    hiddenMatches: number,
  ) {
    const hidden = n.node.data.hidden;
    const gx = ix(M.textX + nameW + 16);
    const tg = el('g', {
      class: hidden ? 'toggle collapsed' : 'toggle',
      'data-toggle': n.id,
      role: 'button',
      tabindex: '-1',
      'aria-label': hidden
        ? [t.expand, t.hiddenCount(hidden), hiddenMatches ? t.hiddenMatches(hiddenMatches) : ''].filter(Boolean).join(', ')
        : t.collapse,
    });
    const hitSize = TOGGLE_HIT_PX;
    el('rect', { class: 'toggle-hit', x: gx - hitSize / 2, y: M.nameMid - hitSize / 2, width: hitSize, height: hitSize }, tg);
    if (hidden) {
      el('path', { class: 'stack', d: `M${gx - 5},${M.nameMid - 1}h8v6h-8zM${gx - 3},${M.nameMid - 4}h8v6` }, tg);
      el('text', { class: 'count', x: rtl ? gx - 9 : gx + 9, y: M.nameMid + 4, 'text-anchor': anchor(rtl) }, tg).textContent = String(hidden);
      if (hiddenMatches) {
        const cw = textWidth(String(hidden), FONT_SMALL);
        const mw = textWidth(String(hiddenMatches), FONT_SMALL);
        const start = 9 + cw + 6;
        const bw = mw + 10;
        const bx = rtl ? gx - start - bw : gx + start;
        el('rect', { class: 'mbadge', x: bx, y: M.nameMid - 8, width: bw, height: 16, rx: 3 }, tg);
        el('text', { class: 'mcount', x: bx + bw / 2, y: M.nameMid + 4, 'text-anchor': 'middle' }, tg).textContent = String(hiddenMatches);
      }
    } else {
      el('path', { class: 'minus', d: `M${gx - 4},${M.nameMid}h8` }, tg);
    }
  }

  private buildFarPaths() {
    const L = this.L!;
    let filled = '', hollow = '', dotted = '', bars = '', dim = '';
    for (const n of L.nodes) {
      const spec = symbolFor(n.node.data.person!);
      const cx = L.rtl ? n.x + n.w - M.symbolX : n.x + M.symbolX;
      const cy = n.y + M.nameMid;
      const d = shapePath(spec.kind, cx, cy, FAR_SYMBOL_SIZE);
      if (this.filterOut?.has(n.id)) dim += d;
      else if (spec.dotted) dotted += d;
      else if (spec.filled) filled += d;
      else hollow += d;
      if (spec.bar) bars += barPath(cx, cy, FAR_SYMBOL_SIZE);
    }
    return { filled, hollow, dotted, bars, dim, edges: this.edges.map((e) => e.d).join('') };
  }

  private drawBands() {
    this.layers.bands
      .selectAll<SVGRectElement, BandRect>('rect')
      .data(this.bands, (b) => String(b.depth))
      .join('rect')
      .attr('class', (b) => (b.odd ? 'band odd' : 'band'))
      .attr('x', (b) => b.x)
      .attr('y', (b) => b.y)
      .attr('width', (b) => b.w)
      .attr('height', (b) => b.h);
    const horizontal = this.L!.orientation === 'h';
    const rules = this.bands.map((b) => (horizontal ? `M${b.x},${b.y}v${b.h}` : `M${b.x},${b.y}h${b.w}`)).join('');
    this.layers.bands.selectAll('path').data([rules]).join('path').attr('class', 'band-rule').attr('d', (d) => d);
  }

  private drawLabels(zt: ZoomTransform) {
    if (!this.L) return;
    const horizontal = this.L.orientation === 'h';
    const rtl = this.L.rtl;
    const { w } = this.viewport();
    const spans = this.labels.children;
    while (spans.length < this.bands.length) this.labels.appendChild(document.createElement('span'));
    while (spans.length > this.bands.length) this.labels.lastChild!.remove();
    this.bands.forEach((b, i) => {
      const span = spans[i] as HTMLSpanElement;
      const roomPx = b.w * zt.k;
      const text = !horizontal || roomPx >= GENERATION_LABEL_MIN_PX ? t.generation(b.depth + 1) : String(b.depth + 1);
      if (span.textContent !== text) span.textContent = text;
      if (horizontal) {
        const x = zt.applyX(b.labelAt);
        const visible = rtl ? x > 0 && x - 40 < w : x < w && x + 40 > 0;
        span.style.display = visible ? '' : 'none';
        span.style.transform = rtl ? `translate(${x - 8}px, 0) translateX(-100%)` : `translate(${x + 8}px, 0)`;
      } else {
        span.style.transform = `translate(0, ${zt.applyY(b.labelAt) - 24}px)`;
        span.style.display = '';
      }
    });
    this.labels.dataset.orientation = horizontal ? 'h' : 'v';
  }

  private drawThread() {
    const L = this.L;
    const sel = this.last.selection;
    const idx = this.last.index;
    const selected = L && sel ? L.byId.get(sel) : undefined;
    const paths: { cls: string; d: string }[] = [];
    const path = this.last.path;
    if (L && idx && path?.to) {
      const chain = pathBetween(idx, path.from, path.to);
      if (chain) {
        let d = '';
        for (let i = 0; i + 1 < chain.length; i++) {
          const a = chain[i];
          const b = chain[i + 1];
          const step = stepBetween(idx, a, b);
          if (step === 'parent') d += buildThread(L as LayoutResult<unknown>, [b, a]);
          else if (step === 'child') d += buildThread(L as LayoutResult<unknown>, [a, b]);
          else d += marriageCurve(L as LayoutResult<unknown>, a, b) ?? '';
        }
        paths.push({ cls: 'thread', d });
      }
      for (const id of [path.from, path.to]) {
        const n = L.byId.get(id);
        if (n) paths.push({ cls: 'underline', d: this.underline(n) });
      }
    } else if (L && selected && idx) {
      const chain = this.last.highlight === 'descendants' ? [sel!] : lineage(idx, sel!);
      paths.push({ cls: 'thread', d: buildThread(L as LayoutResult<unknown>, chain) });
      paths.push({ cls: 'underline', d: this.underline(selected) });
    }
    if (L && this.matchSet.size) {
      let d = '';
      for (const id of this.matchSet) {
        const n = L.byId.get(id);
        if (!n) continue;
        const cx = L.rtl ? n.x + n.w - M.symbolX : n.x + M.symbolX;
        const cy = n.y + M.nameMid;
        const r = MATCH_RING_R;
        d += `M${cx - r},${cy}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`;
      }
      if (d) paths.push({ cls: 'match-ring', d });
    }
    this.layers.thread
      .selectAll('path')
      .data(paths)
      .join('path')
      .attr('class', (p) => p.cls)
      .attr('d', (p) => p.d);
  }

  private underline(n: Laid): string {
    const box = this.boxes.get(n.id);
    const nameW = box ? mainWidth(box.names) : 0;
    const x = this.L!.rtl ? n.x + n.w - M.textX - nameW : n.x + M.textX;
    return `M${x},${n.y + M.nameLine - 1}h${nameW}`;
  }

  private drawCurves() {
    const L = this.L;
    const idx = this.last.index;
    const paths: { d: string; on: boolean }[] = [];
    const sel = this.last.selection;
    if (L && idx && this.last.showCurves) {
      for (const u of idx.model.unions) {
        if (!u.partnerId || !L.byId.has(u.personId) || !L.byId.has(u.partnerId)) continue;
        const d = marriageCurve(L as LayoutResult<unknown>, u.personId, u.partnerId);
        if (d) paths.push({ d, on: sel === u.personId || sel === u.partnerId });
      }
    }
    this.layers.curves
      .selectAll('path')
      .data(paths)
      .join('path')
      .attr('class', (x) => (x.on ? 'curve on' : 'curve'))
      .attr('d', (x) => x.d);
  }
}
