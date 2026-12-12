import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';

const PLAN_02_SECTION_6_5: Record<string, string> = {
  '--surface': '#fff8f1',
  '--surface-low': '#f9f3eb',
  '--surface-mid': '#f4ede5',
  '--surface-high': '#eee7df',
  '--raised': '#ffffff',
  '--ink': '#1e1b17',
  '--ink-muted': '#514535',
  '--line': '#837562',
  '--rule': '#d5c4af',
  '--thread': '#7a2e22',
  '--error': '#ba1a1a',
};

it('tokens.css holds exactly the colour tokens of plan 02 section 6.5', () => {
  const css = readFileSync(resolve(__dirname, '../src/client/styles/tokens.css'), 'utf8');
  const found: Record<string, string> = {};
  for (const m of css.matchAll(/(--[a-z-]+)\s*:\s*([^;]+);/g)) found[m[1]] = m[2].trim().toLowerCase();
  expect(found).toEqual(PLAN_02_SECTION_6_5);
});

it('app.css uses no colour outside the tokens', () => {
  const css = readFileSync(resolve(__dirname, '../src/client/styles/app.css'), 'utf8');
  const literals = [...css.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g)].map((m) => m[0]);
  expect(literals).toEqual([]);
});
