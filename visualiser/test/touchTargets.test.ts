import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TOGGLE_HIT_PX } from '../src/client/tree/render';

const css = readFileSync(resolve(__dirname, '../src/client/styles/app.css'), 'utf8');

interface Rule {
  selectors: string[];
  body: string;
  media: string;
}

function rules(text: string): Rule[] {
  const out: Rule[] = [];
  const stripped = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /(@media[^{]+)\{((?:[^{}]*\{[^{}]*\})*)\s*\}|([^{}@]+)\{([^{}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(stripped))) {
    if (m[1]) {
      for (const inner of rules(m[2])) out.push({ ...inner, media: m[1].trim() });
    } else {
      out.push({ selectors: m[3].split(',').map((s) => s.trim()), body: m[4], media: '' });
    }
  }
  return out;
}

const all = rules(css);

function px(body: string, prop: string): number | null {
  const m = new RegExp(`(?:^|[;\\s])${prop}:\\s*([\\d.]+)(px|rem)`).exec(body);
  if (!m) return null;
  return m[2] === 'rem' ? Number(m[1]) * 16 : Number(m[1]);
}

function largest(selector: string, prop: string): number {
  let best = 0;
  for (const r of all) {
    if (r.media.includes('reduced-motion')) continue;
    if (!r.selectors.includes(selector)) continue;
    const v = px(r.body, prop);
    if (v !== null) best = Math.max(best, v);
  }
  return best;
}

const TARGETS = [
  '.text-button',
  '.icon-button',
  '.chip',
  '.segments button',
  '.row-button',
  '.person-link',
  '.family-entry',
  '.cell-button',
  '.primary-button',
  '.filters select',
  '.filters input',
  '.search input',
  '.breadcrumb button',
  '.country summary',
];

describe('touch targets are at least 44 by 44 px', () => {
  it.each(TARGETS)('%s has a min-height of 44 px or more', (sel) => {
    expect(largest(sel, 'min-height')).toBeGreaterThanOrEqual(44);
  });
  it('icon buttons are square targets', () => {
    expect(largest('.icon-button', 'min-width')).toBeGreaterThanOrEqual(44);
    expect(largest('.cell-button', 'min-width')).toBeGreaterThanOrEqual(44);
  });
  it('the collapse and expand glyphs on the canvas have a 44 px hit area', () => {
    expect(TOGGLE_HIT_PX).toBeGreaterThanOrEqual(44);
  });
  it('the tree control cluster uses 44 px columns', () => {
    const cluster = all.find((r) => r.selectors.includes('.cluster') && /grid-template-columns/.test(r.body));
    expect(cluster?.body).toMatch(/repeat\(2,\s*44px\)/);
  });
});

describe('reduced motion', () => {
  it('turns every transition and animation off', () => {
    const block = /@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    expect(block).toMatch(/transition:\s*none\s*!important/);
    expect(block).toMatch(/animation:\s*none\s*!important/);
  });
  it('transitions are 300 ms or shorter', () => {
    for (const m of css.matchAll(/transition:[^;]*?(\d+)ms/g)) expect(Number(m[1])).toBeLessThanOrEqual(300);
  });
  it('the camera honours the system setting', () => {
    const zoom = readFileSync(resolve(__dirname, '../src/client/tree/zoom.ts'), 'utf8');
    expect(zoom).toMatch(/prefers-reduced-motion: reduce/);
    expect(zoom).toMatch(/reducedMotion\(\) \? 0/);
  });
});
