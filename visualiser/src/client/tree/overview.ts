import type { LayoutResult } from './layout';
import type { BandRect } from './bands';
import { M } from './metrics';

export interface OverviewFrame {
  L: LayoutResult<unknown>;
  bands: BandRect[];
  version: number;
  view: { x0: number; y0: number; x1: number; y1: number };
  lineage: string[];
  matches: Iterable<string>;
}

export interface OverviewFit {
  scale: number;
  ox: number;
  oy: number;
}

export function fitInto(bounds: { x0: number; y0: number; x1: number; y1: number }, w: number, h: number, pad = 6): OverviewFit {
  const bw = Math.max(1, bounds.x1 - bounds.x0);
  const bh = Math.max(1, bounds.y1 - bounds.y0);
  const scale = Math.min((w - 2 * pad) / bw, (h - 2 * pad) / bh);
  const ox = (w - scale * bw) / 2 - scale * bounds.x0;
  const oy = (h - scale * bh) / 2 - scale * bounds.y0;
  return { scale, ox, oy };
}

function cssVar(name: string, fallback: string): string {
  if (typeof getComputedStyle === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

export class Overview {
  private canvas: HTMLCanvasElement;
  private base: HTMLCanvasElement | null = null;
  private baseVersion = -1;
  private fit: OverviewFit = { scale: 1, ox: 0, oy: 0 };
  private last: OverviewFrame | null = null;
  private dragging = false;

  constructor(canvas: HTMLCanvasElement, private onPan: (x: number, y: number) => void) {
    this.canvas = canvas;
    canvas.addEventListener('pointerdown', this.down);
    canvas.addEventListener('pointermove', this.move);
    canvas.addEventListener('pointerup', this.up);
    canvas.addEventListener('pointercancel', this.up);
  }

  destroy() {
    this.canvas.removeEventListener('pointerdown', this.down);
    this.canvas.removeEventListener('pointermove', this.move);
    this.canvas.removeEventListener('pointerup', this.up);
    this.canvas.removeEventListener('pointercancel', this.up);
  }

  private toWorld(ev: PointerEvent): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    const x = ev.clientX - r.left;
    const y = ev.clientY - r.top;
    return [(x - this.fit.ox) / this.fit.scale, (y - this.fit.oy) / this.fit.scale];
  }

  private down = (ev: PointerEvent) => {
    this.dragging = true;
    this.canvas.setPointerCapture?.(ev.pointerId);
    this.onPan(...this.toWorld(ev));
  };

  private move = (ev: PointerEvent) => {
    if (this.dragging) this.onPan(...this.toWorld(ev));
  };

  private up = () => {
    this.dragging = false;
  };

  private size(): { w: number; h: number; dpr: number } {
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    return { w: this.canvas.clientWidth || 200, h: this.canvas.clientHeight || 140, dpr };
  }

  private drawBase(f: OverviewFrame, w: number, h: number, dpr: number) {
    const base = this.base ?? (this.base = document.createElement('canvas'));
    base.width = Math.round(w * dpr);
    base.height = Math.round(h * dpr);
    const c = base.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = cssVar('--surface-high', '#eee7df');
    c.fillRect(0, 0, w, h);
    const { scale, ox, oy } = this.fit;
    const b = f.L.bounds;
    c.fillStyle = cssVar('--surface-mid', '#f4ede5');
    for (const band of f.bands) {
      if (!band.odd) continue;
      const x0 = Math.max(band.x, b.x0);
      const y0 = Math.max(band.y, b.y0);
      const x1 = Math.min(band.x + band.w, b.x1);
      const y1 = Math.min(band.y + band.h, b.y1);
      if (x1 > x0 && y1 > y0) c.fillRect(ox + x0 * scale, oy + y0 * scale, (x1 - x0) * scale, (y1 - y0) * scale);
    }
    c.fillStyle = cssVar('--ink-muted', '#514535');
    for (const n of f.L.nodes) {
      const cx = f.L.rtl ? n.x + n.w - M.symbolX : n.x + M.symbolX;
      c.fillRect(Math.round(ox + cx * scale), Math.round(oy + (n.y + M.nameMid) * scale), 1, 1);
    }
    this.baseVersion = f.version;
  }

  draw(f: OverviewFrame) {
    this.last = f;
    const { w, h, dpr } = this.size();
    const W = Math.round(w * dpr);
    const H = Math.round(h * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
      this.baseVersion = -1;
    }
    if (this.baseVersion !== f.version) {
      this.fit = fitInto(f.L.bounds, w, h);
      this.drawBase(f, w, h, dpr);
    }
    const c = this.canvas.getContext('2d');
    if (!c || !this.base) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.base, 0, 0);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { scale, ox, oy } = this.fit;
    const thread = cssVar('--thread', '#7a2e22');
    const point = (id: string): [number, number] | null => {
      const n = f.L.byId.get(id);
      if (!n) return null;
      const cx = f.L.rtl ? n.x + n.w - M.symbolX : n.x + M.symbolX;
      return [ox + cx * scale, oy + (n.y + M.nameMid) * scale];
    };
    c.fillStyle = thread;
    for (const id of f.matches) {
      const p = point(id);
      if (!p) continue;
      c.beginPath();
      c.arc(p[0], p[1], 2.5, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = thread;
    c.lineWidth = 1.5;
    if (f.lineage.length > 1) {
      c.beginPath();
      let started = false;
      for (const id of f.lineage) {
        const p = point(id);
        if (!p) continue;
        if (!started) c.moveTo(p[0], p[1]);
        else c.lineTo(p[0], p[1]);
        started = true;
      }
      c.stroke();
    }
    const v = f.view;
    const x0 = Math.max(0, ox + v.x0 * scale);
    const y0 = Math.max(0, oy + v.y0 * scale);
    const x1 = Math.min(w, ox + v.x1 * scale);
    const y1 = Math.min(h, oy + v.y1 * scale);
    if (x1 > x0 && y1 > y0) c.strokeRect(x0 + 0.75, y0 + 0.75, Math.max(2, x1 - x0 - 1.5), Math.max(2, y1 - y0 - 1.5));
  }

  redraw() {
    if (this.last) this.draw(this.last);
  }
}
